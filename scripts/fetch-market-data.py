#!/usr/bin/env python3
"""
BLR IT Pulse - Market Data Fetcher
Fetches the IT index, the Nifty 50 and IT stock prices.
US layoffs figures are maintained by hand.
Run: python scripts/fetch-market-data.py
"""

import json
import sys
from datetime import datetime
from pathlib import Path

try:
    import yfinance as yf
except ImportError:
    print("Error: yfinance not installed. Run: pip install yfinance")
    sys.exit(1)


SCRIPT_DIR = Path(__file__).parent.parent
DATA_DIR = SCRIPT_DIR / "data"
MARKET_FILE = DATA_DIR / "market.json"


def load_json(filepath):
    with open(filepath, "r") as f:
        return json.load(f)


def save_json(filepath, data):
    with open(filepath, "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def create_snapshot(data):
    import copy
    snapshot = {
        "date": datetime.now().strftime("%Y-%m-%d"),
        "bse_it_index": copy.deepcopy(data.get("bse_it_index", {})),
        "nifty_50": copy.deepcopy(data.get("nifty_50", {})),
        "it_stocks": copy.deepcopy(data.get("it_stocks", [])),
        "us_layoffs": copy.deepcopy(data.get("us_layoffs", {})),
    }
    older = [s for s in data.get("snapshots", []) if s["date"] != snapshot["date"]]
    data["snapshots"] = [snapshot] + older[:51]


def get_index(symbol):
    """Latest close, the close a year ago, and the last close of each of the past 6 months."""
    closes = yf.Ticker(symbol).history(period="1y")["Close"].dropna()

    if closes.empty:
        return None, None, None

    by_month = {}
    for date, close in closes.items():
        by_month[date.strftime("%Y-%m-01")] = round(close)

    history = [{"date": month, "value": value} for month, value in sorted(by_month.items())]
    year_ago = {"date": closes.index[0].strftime("%Y-%m-%d"), "value": round(closes.iloc[0])}
    return round(closes.iloc[-1]), year_ago, history[-6:]


def get_stock_data(tickers_info):
    stocks = []
    
    for ticker_info in tickers_info:
        ticker = yf.Ticker(ticker_info["yahoo_ticker"])
        hist = ticker.history(period="1d")
        
        if hist.empty:
            stocks.append(ticker_info)
            continue
        
        price = round(hist["Close"].iloc[-1] * ticker_info.get("price_multiplier", 1))
        
        ticker_info["price_inr"] = price
        stocks.append(ticker_info)
    
    return stocks


def calculate_signal(history_values):
    if len(history_values) < 2:
        return "neutral"
    
    recent = history_values[-3:]
    older = history_values[:-3] or history_values[:1]
    recent_avg = sum(recent) / len(recent)
    older_avg = sum(older) / len(older)
    
    if older_avg == 0:
        return "neutral"
    
    change_pct = ((recent_avg - older_avg) / older_avg) * 100
    
    if change_pct < -20:
        return "bearish"
    elif change_pct < -10:
        return "warning"
    elif change_pct < 10:
        return "neutral"
    else:
        return "bullish"


def main():
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M')}] Fetching market data...")
    
    data = load_json(MARKET_FILE)
    
    for key, symbol in [("bse_it_index", "^CNXIT"), ("nifty_50", "^NSEI")]:
        label = data[key]["label"]
        current, year_ago, history = get_index(symbol)
        if current is None:
            print(f"Error: could not fetch {label}, market.json left unchanged")
            sys.exit(1)
        data[key]["current"] = current
        data[key]["year_ago"] = year_ago
        data[key]["history"] = history
        data[key]["signal"] = calculate_signal([h["value"] for h in history])
        change = (current - history[0]["value"]) / history[0]["value"] * 100
        since = datetime.strptime(history[0]["date"], "%Y-%m-%d").strftime("%b %Y")
        data[key]["note"] = f"{change:+.1f}% since {since}"
        print(f"  {label}: {current}")

    stock_tickers = [
        {"ticker": "TCS", "yahoo_ticker": "TCS.NS", "price_multiplier": 1},
        {"ticker": "INFY", "yahoo_ticker": "INFY.NS", "price_multiplier": 1},
        {"ticker": "WIPRO", "yahoo_ticker": "WIPRO.NS", "price_multiplier": 1},
        {"ticker": "HCLTECH", "yahoo_ticker": "HCLTECH.NS", "price_multiplier": 1},
    ]
    
    stocks = get_stock_data(stock_tickers)
    
    for stock in stocks:
        if "price_inr" in stock:
            for old_stock in data["it_stocks"]:
                if old_stock["ticker"] == stock["ticker"]:
                    old_stock["price_inr"] = stock["price_inr"]
                    print(f"  {stock['ticker']}: {stock['price_inr']}")
                    break
    
    data["_meta"]["last_updated"] = datetime.now().strftime("%Y-%m-%d")
    data["_meta"]["updated_by"] = "auto-fetcher"
    
    create_snapshot(data)
    save_json(MARKET_FILE, data)
    print("Done!")


if __name__ == "__main__":
    main()
