# EcoEye 🌍

**EcoEye** is an AI-powered satellite environmental intelligence platform that screens **real Sentinel-2 (Copernicus/ESA)** imagery to flag *potential* landfill / illegal dumping sites, compare change over time, and generate evidence-based alerts on an interactive map.

> **Transparency first:** EcoEye does **not** claim confirmed illegal landfills. Detections are heuristic spectral screenings of real satellite observations and are labeled **“Potential Dumping Site — requires verification.”** Every result carries source metadata, confidence, and the model version.

![EcoEye](https://img.shields.io/badge/data-Sentinel--2%20L2A-34d399) ![FastAPI](https://img.shields.io/badge/backend-FastAPI-0ea5a3) ![React](https://img.shields.io/badge/frontend-React%20%2B%20Vite-4f8cff)

## What it does
- **Real satellite imagery** — fetches actual Sentinel-2 Level-2A scenes via the Earth Search STAC API (Copernicus/ESA) for any lat/lon and date range (cloud-cover filtered).
- **AI spectral screening** — analyzes real scene pixels (greenness/NDVI-proxy, brownness, grayness, brightness, texture) to produce a transparent risk/confidence score and area estimate.
- **Change detection lab** — before/after comparison of two real observations with a visual slider and change summary.
- **Interactive global map** — dark satellite basemap (OSM + Esri imagery), risk-colored markers, known-site reference markers, geocoding search, and on-demand analysis.
- **Alerts** — severity-ranked alerts with evidence, coordinates, recommended action, read/investigated state, and dedupe.
- **Monitoring zones** — save locations with radius/threshold/frequency.
- **Investigation reports** — per-detection evidence, signals, history, OSM/Google Maps links, CSV export.
- **Community reporting** — citizen submissions for suspected dumping (for review/cross-check).

## Real data sources
- **Sentinel-2 L2A** (Copernicus/ESA) via Earth Search STAC: https://earth-search.aws.element84.com/v1 (collection sentinel-2-l2a). Stores item id, capture date, cloud cover, bbox, and asset links per observation.
- **OpenStreetMap / Nominatim** for geocoding and map context.
- A curated list of **publicly documented landfill coordinates** (OSM/Wikipedia/public records) used as monitoring seeds (clearly labeled).

## Architecture
`
ecoeye/
  backend/ (FastAPI, SQLAlchemy/SQLite, httpx, numpy, Pillow)
    app/
      routers/   core, analysis, stats, community
      services/  satellite (STAC/Nominatim), detection (pixel spectral baseline), alerts
      models/    entities (zones, observations, detections, changes, alerts, reports)
  frontend/ (React + TypeScript + Vite + Tailwind + Leaflet + Recharts)
    src/pages/ Landing, Dashboard, Map, Compare, Alerts, Zones, Reports, Community, Settings, Investigation
`

## Run locally

### 1) Backend
`ash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example ../.env   # adjust if needed
uvicorn app.main:app --reload --port 8000
`
API: http://localhost:8000 (docs at /docs)

### 2) Frontend
`ash
cd frontend
npm install
npm run dev
`
App: http://localhost:5173 (proxies /api to the backend)

### Quick demo
1. Open the Dashboard and click **“Scan known sites (real)”** — fetches real Sentinel-2 scenes for documented landfill sites and runs analysis.
2. Open **Satellite Map**, search a place, click **Analyze location**.
3. Open **Change Lab** to compare two real dates for a location.

## Environment variables
See .env.example.
`
ECOEYE_DB_URL=sqlite+aiosqlite:///./ecoeye.db
MPC_API_KEY=                # optional
NASA_EARTHDATA_TOKEN=       # optional
SMTP_HOST=...               # optional email alerts
FRONTEND_ORIGIN=http://localhost:5173
`

## Model & limitations (important)
- Model: ecoeye-baseline-v1-spectral — heuristic pixel analysis of real Sentinel-2 visual imagery. **Not** a trained segmentation model, **not** ground truth.
- Outputs are **potential** detections requiring field verification; areas are estimates; cloud/seasonality affect signals.
- “Real-time” = latest available satellite pass (revisit/processing dependent).
- Upgrade path: train a U-Net segmentation model on labeled landfill masks over Sentinel-2 bands and swap services/detection.py.

## License
MIT (code). Satellite data © Copernicus/ESA (Sentinel-2). Map © OpenStreetMap contributors, © CARTO, © Esri.
## Deploy (live URL)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Hufaidkhan369/ecoeye)

This repo is a **single-service deploy** (FastAPI serves the built React app). One click above, or:

This repo is set up as a **single-service deploy**: FastAPI serves the built React app.

### Option A — Render (recommended, free tier)
1. Push this repo to GitHub (already done).
2. In [Render](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Connect the repo `Hufaidkhan369/ecoeye`. Render will detect `render.yaml` (Docker).
4. Deploy. Your live URL will be `https://<name>.onrender.com`.

### Option B — Railway
1. [Railway](https://railway.app) → New Project → Deploy from GitHub → select `ecoeye`.
2. It will use the `Dockerfile`. Set no extra env vars needed (PORT is injected).
3. Generate a domain in Settings → Networking.

### Option C — Docker locally / any VM
```bash
docker build -t ecoeye .
docker run -p 8000:8000 ecoeye
# open http://localhost:8000
```

### Option D — GitHub Pages (frontend only) + a hosted API
Not recommended because the backend does the real Sentinel-2 fetch/analysis. Use Option A/B for the full working app.
