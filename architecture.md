# BLR IT Pulse - Architecture

## Overview

BLR IT Pulse is an open-source dashboard tracking AI disruption signals across Bangalore's IT ecosystem. It aggregates leading indicators to help IT professionals make proactive career decisions.

**Repository**: [parth-bhadra/blr-it-pulse](https://github.com/parth-bhadra/blr-it-pulse)  
**Live Dashboard**: [parth-bhadra.github.io/blr-it-pulse](https://parth-bhadra.github.io/blr-it-pulse)

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18.2.0 + Vite 5.1.0 |
| **Charts** | Chart.js 4.4.1 + react-chartjs-2 5.2.0 |
| **Styling** | Inline styles + CSS variables |
| **Fonts** | IBM Plex Mono + IBM Plex Sans |
| **Icons** | Lucide React 0.383.0 |
| **Utilities** | date-fns 3.3.1 |
| **Data Scripts** | Python 3.12 + yfinance |
| **Container** | Docker |
| **Data Layer** | Static JSON files |
| **Deployment** | GitHub Pages via GitHub Actions |

---

## Directory Structure

```
blr-it-pulse/
├── .github/
│   ├── workflows/
│   │   ├── deploy.yml       # GitHub Pages deployment
│   │   ├── validate-data.yml # JSON validation on PRs
│   │   └── fetch-data.yml    # Auto-fetch market & hiring data
│   └── ISSUE_TEMPLATE/
│       └── data_point.yml
│
├── data/                    # Tracked indicator data
│   ├── market.json         # Nifty IT index, Nifty 50, global layoffs
│   ├── hiring.json         # Job ads, campus hiring
│   ├── blr-ground.json     # Office space
│   ├── india-layoffs.json  # IT job cuts in India, with links
│   ├── public-data.json    # IT staff, exports, labour survey, US job ads
│   └── scores.json         # Score weights + signal feed
│
├── scripts/
│   ├── fetch-market-data.py   # Fetches Nifty IT index, Nifty 50
│   ├── fetch-hiring-data.py   # Fetches job counts (Adzuna)
│   ├── fetch-all-data.py      # Runs both fetchers
│   └── validate-data.js       # JSON schema validator
│
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   └── components/
│       ├── Header.jsx, RiskMeter.jsx, MarketLayer.jsx
│       ├── HiringLayer.jsx, BLRGroundLayer.jsx
│       ├── IndiaLayoffsLayer.jsx, PublicDataLayer.jsx
│       ├── SignalFeed.jsx, ContributeBar.jsx, ContributeModal.jsx
│       ├── Footer.jsx, ui.jsx
│
├── public/favicon.svg
├── Dockerfile               # Data fetcher container
├── .dockerignore
├── index.html
├── vite.config.js
├── package.json
└── requirements.txt        # Python dependencies
```

---

## Data Architecture

### Signal Layers

| Layer | Source File | Update Frequency | Update Method |
|-------|-------------|------------------|---------------|
| **Market signals** | `market.json` | Weekly (auto) | Yahoo Finance API |
| **Hiring signals** | `hiring.json` | Job ads weekly (auto), campus hiring by hand | Adzuna API, company reports |
| **BLR ground truth** | `blr-ground.json` | Quarterly | Cushman & Wakefield report, by hand |
| **IT layoffs in India** | `india-layoffs.json` | As they happen | Company statements and news reports, by hand |
| **Public IT jobs data** | `public-data.json` | Weekly (auto), staff quarterly and exports yearly by hand | See `_meta.how_to_update` |

### Data Sources

| Data | Source | Automatable |
|------|--------|-------------|
| Nifty IT Index | Yahoo Finance (`^CNXIT`) | ✅ Yes |
| Nifty 50 | Yahoo Finance (`^NSEI`) | ✅ Yes |
| Job posting counts | Adzuna API | ✅ Yes |
| Campus hiring | Company results and executives' statements | ❌ Manual |
| Office space | Cushman & Wakefield MarketBeat | ❌ Manual |
| IT layoffs in India | Company statements, news reports | ❌ Manual |
| Software exports | Reserve Bank of India survey | ❌ Manual |

### Historical Snapshots

Automated data files preserve historical snapshots before each update:

- **Location**: `snapshots[]` array within each data file
- **Retention**: Last 52 weekly snapshots (60 for hiring counts)
- **Trigger**: Automatically saved by fetch scripts on each run
- **Access**: Available in frontend via `data.market.json.snapshots`

Example snapshot structure:
```json
"snapshots": [
  {
    "date": "2026-03-19",
    "bse_it_index": { "current": 28580, ... },
    "us_layoffs": {...}
  }
]
```

---

## Component Architecture

```
App (App.jsx)
├── Header
├── RiskMeter (MiniBar)
├── MarketLayer (Card, IndRow, Line, Bar charts)
├── HiringLayer (Card, IndRow)
├── BLRGroundLayer (Card, IndRow)
├── IndiaLayoffsLayer (Card, IndRow)
├── PublicDataLayer (Card, IndRow)
├── SignalFeed
├── ContributeBar
├── ContributeModal
└── Footer
```

---

## CI/CD Pipeline

### Workflows

1. **deploy.yml** - On push to master
   - Builds React app
   - Deploys to GitHub Pages

2. **fetch-data.yml** - Weekly (Mondays 6 AM UTC)
   - Builds Docker container
   - Fetches market data (Yahoo Finance)
   - Fetches hiring data (Adzuna)
   - Creates PR with updated JSON files

3. **validate-data.yml** - On PR to `data/**`
   - Validates JSON schema
   - Checks data types and ranges

---

## Data Automation

### Market Data Fetcher (`scripts/fetch-market-data.py`)

Fetches from Yahoo Finance:
- Nifty IT Index (`^CNXIT`) and Nifty 50 (`^NSEI`), with the last close of each of the past 6 months
- Auto-calculates signal based on trend

### Hiring Data Fetcher (`scripts/fetch-hiring-data.py`)

Source: **Adzuna API** - Free job aggregation API. Its terms require a credit wherever the data is published: the script writes it to `_meta.attribution`, and the hiring card shows it next to any Adzuna figure.

If Adzuna is unavailable, that week has no count and the run shows a warning.

Raw counts are saved in `snapshots[].job_counts` with their source and search term.
The dashboard shows the latest counts. A year-over-year change appears only when there is
a count from about a year earlier for the same source and term. Counts below 20 are ignored as failed searches.

Job categories tracked:
- Manual QA / Testing
- L1 / L2 IT Support
- Fresher IT (0-2 yrs)
- Data Engineering
- AI / ML Engineering
- Cloud / Cybersecurity

### Docker Setup

```bash
# Build image
docker build -t blr-it-pulse-data .

# Run all fetchers
docker run --rm -v "$(pwd)/data:/app/data" blr-it-pulse-data

# Run specific fetcher
docker run --rm -v "$(pwd)/data:/app/data" blr-it-pulse-data python scripts/fetch-market-data.py
docker run --rm -v "$(pwd)/data:/app/data" blr-it-pulse-data python scripts/fetch-hiring-data.py

# With Adzuna API keys
docker run --rm \
  -v "$(pwd)/data:/app/data" \
  -e ADZUNA_APP_ID=xxx \
  -e ADZUNA_APP_KEY=xxx \
  blr-it-pulse-data
```

### Required Secrets

For GitHub Actions, add these secrets:
- `ADZUNA_APP_ID` - From [developer.adzuna.com](https://developer.adzuna.com)
- `ADZUNA_APP_KEY` - From developer portal

---

## Build Commands

### Frontend (Node.js)

```bash
npm install      # Install dependencies
npm run dev      # Start dev server (localhost:5173)
npm run build    # Production build to dist/
npm run preview  # Preview production build
```

### Data Scripts (Docker)

```bash
# Build
docker build -t blr-it-pulse-data .

# Fetch all data
docker run --rm -v "$(pwd)/data:/app/data" blr-it-pulse-data
```

### Validation

```bash
node scripts/validate-data.js   # Validate JSON data
```

---

## State Management

- **Minimal local state**: Only `modalOpen` in `App.jsx`
- **No global state library**: Props-driven data flow
- **No API calls at runtime**: Data imported from JSON at build time

---

## Contribution Model

### Automated Updates
- Market data: Updated weekly via GitHub Actions
- Hiring data: Updated weekly via GitHub Actions

### Manual Contributions

1. **No-code**: GitHub Issue with `data_point.yml` template
2. **Code**: Edit JSON files in a PR

### Data Quality Standards

- Always cite a source (URL preferred)
- Be conservative - don't overstate risk
- Use correct observation dates (YYYY-MM-DD)
- Mark estimates with notes
- Percentage changes should be YoY unless specified
- Update `_meta.last_updated` and `_meta.updated_by`

---

## Styling

- Inline styles with CSS variables (`index.css`)
- No CSS framework
- Custom scrollbar styling

```css
:root {
  --bg: #0a0c0f;
  --bg2: #111318;
  --accent: #f97316;
  --green: #22d3a0;
  --red: #f43f5e;
  --mono: 'IBM Plex Mono', monospace;
  --sans: 'IBM Plex Sans', sans-serif;
}
```

---

## Notable Features

- **Circular Risk Gauge**: SVG-based animated gauge
- **Scrolling Signal Feed**: CSS animation ticker with pause-on-hover
- **Responsive Grid**: Auto-fit two-column layout
- **Color-coded Indicators**: Semantic coloring by signal type
- **Live Badge Animation**: Pulsing indicator
- **Contribution Modal**: In-app data submission form
- **Automated Data Fetching**: Weekly market & hiring data updates
