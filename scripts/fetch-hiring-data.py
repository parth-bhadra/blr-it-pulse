#!/usr/bin/env python3
"""
BLR IT Pulse - Hiring Data Fetcher
Fetches job posting data from Adzuna API (primary) with Naukri scraping fallback.

Run: python scripts/fetch-hiring-data.py

Environment variables:
  ADZUNA_APP_ID - Your Adzuna App ID (https://developer.adzuna.com)
  ADZUNA_APP_KEY - Your Adzuna App Key

Each run stores the raw counts in snapshots[]. A year-over-year change is only
published once there is a count from about a year earlier for the same source
and search term; until then the maintained values are left alone.
"""

import json
import os
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path

import requests

SCRIPT_DIR = Path(__file__).parent.parent
DATA_DIR = SCRIPT_DIR / "data"
HIRING_FILE = DATA_DIR / "hiring.json"

ADZUNA_APP_ID = os.environ.get("ADZUNA_APP_ID")
ADZUNA_APP_KEY = os.environ.get("ADZUNA_APP_KEY")

# Adzuna only returns ads that match every word, so keep its terms short.
# adzuna_category limits a broad term to one of Adzuna's own job categories.
# Changing a term or category restarts the year-over-year comparison for that category.
SEARCH_CONFIGS = {
    "manual_qa": {"adzuna": "manual testing", "naukri": "manual testing jobs bangalore"},
    "l1_l2_support": {"adzuna": "helpdesk", "naukri": "it support helpdesk jobs bangalore"},
    "fresher_it": {"adzuna": "fresher", "adzuna_category": "it-jobs", "naukri": "software engineer fresher jobs bangalore"},
    "data_engineering": {"adzuna": "data engineer", "naukri": "data engineer jobs bangalore"},
    "ai_ml": {"adzuna": "machine learning", "naukri": "machine learning engineer jobs bangalore"},
    "cloud_security": {"adzuna": "cloud security", "naukri": "cloud security engineer jobs bangalore"},
}

# Adzuna's terms require this credit wherever its counts are published.
ADZUNA_ATTRIBUTION = {
    "text": 'Job counts marked "adzuna" are from The Adzuna API',
    "url": "https://www.adzuna.in",
}

# Fewer postings than this in all of Bangalore means the search is broken.
MIN_PLAUSIBLE_COUNT = 20

# Weekly snapshots to keep: a year, plus slack for the comparison below.
MAX_SNAPSHOTS = 60
YEAR_AGO_DAYS = 364
YEAR_AGO_TOLERANCE_DAYS = 21


def load_json(filepath):
    with open(filepath, "r") as f:
        return json.load(f)


def save_json(filepath, data):
    with open(filepath, "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def add_snapshot(data, counts, today):
    snapshots = [s for s in data.get("snapshots", []) if s["date"] != today]
    snapshots.insert(0, {"date": today, "job_counts": counts})
    data["snapshots"] = snapshots[:MAX_SNAPSHOTS]


def find_year_ago_count(data, job_id, latest, today):
    """Count from about a year before today, for the same source and search term."""
    target = datetime.strptime(today, "%Y-%m-%d") - timedelta(days=YEAR_AGO_DAYS)
    best = None
    for snapshot in data.get("snapshots", []):
        old = snapshot.get("job_counts", {}).get(job_id)
        if not old or (old["source"], old["query"]) != (latest["source"], latest["query"]):
            continue
        gap = abs((datetime.strptime(snapshot["date"], "%Y-%m-%d") - target).days)
        if gap <= YEAR_AGO_TOLERANCE_DAYS and (best is None or gap < best[0]):
            best = (gap, old["count"])
    return best[1] if best else None


def fetch_adzuna_count(search_term, category=None, location="Bangalore"):
    if not ADZUNA_APP_ID or not ADZUNA_APP_KEY:
        return None

    try:
        url = f"https://api.adzuna.com/v1/api/jobs/in/search/1/"
        params = {
            "app_id": ADZUNA_APP_ID,
            "app_key": ADZUNA_APP_KEY,
            "what": search_term,
            "where": location,
            "results_per_page": 0,
        }
        if category:
            params["category"] = category
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()
        return response.json().get("count", 0)
    except Exception as e:
        print(f"    Adzuna error for '{search_term}': {e}")
        return None


def calculate_signal(yoy_pct):
    if yoy_pct <= -20:
        return "critical"
    elif yoy_pct <= -10:
        return "high"
    elif yoy_pct <= -5:
        return "warning"
    elif yoy_pct <= 5:
        return "neutral"
    return "growing"


def try_naukri_fallback(search_term):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        return None

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            )
            page = context.new_page()

            url = f"https://www.naukri.com/jobs-in-bangalore-{search_term.replace(' ', '-')}"
            page.goto(url, timeout=30000, wait_until="domcontentloaded")
            time.sleep(2)

            page.wait_for_selector(".count-heading", timeout=10000)
            count_text = page.locator(".count-heading").text_content()

            count = 0
            for char in count_text:
                if char.isdigit():
                    count = count * 10 + int(char)

            browser.close()
            return count if count > 0 else None
    except Exception:
        return None


def fetch_job_counts():
    counts = {}

    for job_id, config in SEARCH_CONFIGS.items():
        print(f"  Fetching: {job_id}")

        category = config.get("adzuna_category")
        source, query = "adzuna", config["adzuna"]
        count = fetch_adzuna_count(query, category)
        if category:
            query = f"{query} [{category}]"

        if count is None:
            print("    Adzuna unavailable, trying Naukri fallback...")
            source, query = "naukri", config["naukri"]
            count = try_naukri_fallback(query)

        if count is None:
            print("    Failed, no count recorded")
        elif count < MIN_PLAUSIBLE_COUNT:
            print(f"    Ignored: {count} jobs for '{query}' is too few to be real")
        else:
            counts[job_id] = {"count": count, "source": source, "query": query}
            print(f"    Found: {count} jobs")

    return counts


def main():
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] Fetching hiring data...")

    if ADZUNA_APP_ID and ADZUNA_APP_KEY:
        print("Using Adzuna API (primary) + Naukri fallback")
    else:
        print("Adzuna credentials not set. Using Naukri scraping only.")
        print("Get free API keys at: https://developer.adzuna.com")

    today = datetime.now().strftime("%Y-%m-%d")
    data = load_json(HIRING_FILE)
    counts = fetch_job_counts()

    if not counts:
        print("Error: no usable job counts, hiring.json left unchanged")
        sys.exit(1)

    published = False
    for job in data["job_postings"]:
        latest = counts.get(job["id"])
        if latest is None:
            continue

        previous = find_year_ago_count(data, job["id"], latest, today)
        if previous is None:
            print(f"  {job['id']}: {latest['count']} jobs (no year-ago count yet)")
            continue

        yoy_change = round((latest["count"] - previous) / previous * 100, 1)
        job["source"] = latest["source"]
        job["current_monthly_postings"] = latest["count"]
        job["prev_year_monthly_postings"] = previous
        job["yoy_change_pct"] = yoy_change
        job["signal"] = calculate_signal(yoy_change)
        job["trend"] = (job["trend"] + [yoy_change])[-6:]
        published = True
        print(f"  {job['id']}: {latest['count']} jobs (YoY: {yoy_change:+.1f}%)")

    add_snapshot(data, counts, today)
    data["_meta"]["attribution"] = ADZUNA_ATTRIBUTION

    # last_updated dates the values shown on the dashboard, not the raw counts.
    if published:
        data["_meta"]["last_updated"] = today
        data["_meta"]["updated_by"] = "auto-fetcher"

    save_json(HIRING_FILE, data)
    print("Done!")


if __name__ == "__main__":
    main()
