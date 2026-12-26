#!/usr/bin/env python3
"""
BLR IT Pulse - Fetch All Data
Runs all data fetchers. Exits non-zero if any of them fails, so the
workflow run is marked as failed instead of publishing partial data.
"""

import subprocess
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).parent
FETCHERS = ["fetch-market-data.py", "fetch-hiring-data.py", "fetch-public-data.py"]

failed = [
    name for name in FETCHERS
    if subprocess.run([sys.executable, str(SCRIPTS_DIR / name)]).returncode != 0
]

if failed:
    print(f"Failed: {', '.join(failed)}")
    sys.exit(1)
