#!/usr/bin/env python3
"""
BLR IT Pulse - Public Data Fetcher
Fetches two free sources that allow reuse with credit:
  - Indeed Hiring Lab: US software job ads (CC BY 4.0), refreshed weekly
  - MoSPI Periodic Labour Force Survey: IT and communications' share of workers, yearly
Staff numbers in the same file are maintained by hand.
Run: python scripts/fetch-public-data.py
"""

import csv
import json
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import requests

PUBLIC_FILE = Path(__file__).parent.parent / "data" / "public-data.json"

INDEED_URL = "https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/US/job_postings_by_sector_US.csv"
INDEED_SECTOR = "Software Development"

PLFS_URL = "https://api.mospi.gov.in/api/plfs/getData"
PLFS_PARAMS = {
    "indicator_code": 4,          # percentage distribution of workers
    "frequency_code": 1,          # annual, the only frequency split by industry
    "year_type_code": 2,          # calendar year
    "industry_section_code": 11,  # J: information and communication
    "state_code": "99,13",        # all India, Karnataka
    "gender_code": 3,             # everyone
    "sector_code": 2,             # urban
    "limit": 200,
    "Format": "JSON",
}
PLFS_KEYS = {"Karnataka": "karnataka_urban_pct", "All India": "india_urban_pct"}


def fetch_us_software_postings():
    response = requests.get(INDEED_URL, timeout=60)
    response.raise_for_status()

    index = {
        row["date"]: float(row["indeed_job_postings_index"])
        for row in csv.DictReader(response.text.splitlines())
        if row["display_name"] == INDEED_SECTOR and row["variable"] == "total postings"
    }
    latest = max(index)
    # The series is daily, so the same weekday 52 weeks earlier is always present.
    year_ago = (date.fromisoformat(latest) - timedelta(weeks=52)).isoformat()

    return {
        "date": latest,
        "index": index[latest],
        "year_ago_date": year_ago,
        "year_ago_index": index[year_ago],
        "yoy_change_pct": round((index[latest] / index[year_ago] - 1) * 100, 1),
        "note": "100 = 1 February 2020, seasonally adjusted",
        "source": "Indeed Hiring Lab",
        "source_url": "https://github.com/hiring-lab/job_postings_tracker",
        "licence": "CC BY 4.0",
    }


def fetch_labour_survey():
    response = requests.get(PLFS_URL, params=PLFS_PARAMS, timeout=60)
    response.raise_for_status()

    by_year = {}
    for row in response.json()["data"]:
        year = int(row["year"].removeprefix("PLFS "))
        by_year.setdefault(year, {})[PLFS_KEYS[row["state"]]] = float(row["value"])

    history = [
        {"year": year, **values}
        for year, values in sorted(by_year.items())
        if len(values) == len(PLFS_KEYS)
    ]
    if len(history) < 2:
        raise ValueError(f"expected several years of data, got {len(history)}")

    return {
        "history": history,
        "note": "Information and communication as a share of all urban workers. A survey estimate, so small changes may be noise.",
        "source": "Periodic Labour Force Survey, Ministry of Statistics (MoSPI)",
        "source_url": "https://esankhyiki.mospi.gov.in",
    }


def main():
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] Fetching public data...")
    data = json.loads(PUBLIC_FILE.read_text())
    before = json.dumps(data)

    try:
        data["us_software_postings"] = fetch_us_software_postings()
        print(f"  US software job ads: {data['us_software_postings']['yoy_change_pct']:+.1f}% YoY")
    except (requests.RequestException, KeyError, ValueError) as e:
        print(f"Error: could not fetch US software job ads, public-data.json left unchanged: {e!r}")
        sys.exit(1)

    # This survey changes once a year, so an outage is not worth failing the weekly update.
    try:
        data["labour_survey"] = fetch_labour_survey()
        print(f"  Labour survey: {data['labour_survey']['history'][-1]}")
    except (requests.RequestException, KeyError, ValueError) as e:
        print(f"::warning::Labour survey not updated, keeping the saved figures: {e!r}")

    if json.dumps(data) != before:
        data["_meta"]["last_updated"] = date.today().isoformat()
        data["_meta"]["updated_by"] = "auto-fetcher"
        PUBLIC_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print("Done!")


if __name__ == "__main__":
    main()
