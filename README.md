# OrbitWatch — Satellite Collision Risk Tracker

Real NORAD orbital data, live SGP4 propagation, and AI-generated collision risk briefings.

## What it does

- **Pulls real TLE data** from CelesTrak (NORAD-tracked objects — satellites + debris)
- **SGP4 orbital propagation** via Skyfield to compute live lat/lon/altitude for every object
- **Conjunction detection** samples satellite positions at 10-minute intervals over 3 hours to find close-approach pairs, flagged as CRITICAL / HIGH / MODERATE / LOW
- **3D interactive globe** built with Three.js — 1 000+ objects rendered via InstancedMesh in a single draw call
- **Claude AI briefings** stream plain-English risk analysis for any satellite or conjunction

## Stack

- **Frontend** — React + Three.js (@react-three/fiber) + Zustand + Tailwind CSS
- **Backend** — FastAPI + Skyfield (SGP4) + Python asyncio
- **AI** — Claude API (Anthropic) streaming via SSE
- **Data** — CelesTrak public TLE feeds (no API key needed)
- **Deploy** — Docker Compose

---

## Run it (3 steps)

**Step 1 — Clone**
```bash
git clone https://github.com/deekshitha430/orbitwatch.git
cd orbitwatch
```

**Step 2 — Add API key**
```bash
cp .env.example .env
# edit .env → paste your Anthropic API key
```

**Step 3 — Start**
```bash
docker compose up --build
```

Open **http://localhost:5173**

The backend fetches TLE data on startup and begins propagating orbits. The 3D globe populates within ~30 seconds.

---

## How to use

| Action | What happens |
|---|---|
| **Drag** the globe | Rotate to any angle |
| **Scroll** | Zoom in/out |
| **Click any dot** | Opens satellite detail panel |
| **Click "Generate AI Risk Briefing"** | Claude streams a risk assessment |
| **Click a conjunction alert** (left sidebar) | Claude briefs the close-approach event |

**Colour coding:**
- 🔵 Indigo — LEO < 600 km (ISS, Starlink, weather sats)
- 🔵 Cyan — LEO+ 600–2 000 km
- 🟢 Green — MEO 2 000–35 000 km (GPS, Galileo)
- 🟡 Amber — GEO > 35 000 km (communications sats)
- 🔴 Red — High-risk conjunction involved

---

## Architecture

```
CelesTrak TLE feeds
       ↓
tle_fetcher.py → downloads & caches TLE data every 4 h
       ↓
propagator.py  → SGP4 via Skyfield → lat/lon/alt for each object
       ↓
conjunction.py → pairwise distance sampling → close-approach ranking
       ↓
FastAPI API → /api/satellites, /api/conjunctions, /api/stats
       ↓
React frontend → Three.js Globe + Claude AI briefings
```

Background tasks run on startup:
- **Position loop**: recomputes all orbits every 60 s
- **Conjunction loop**: reruns close-approach analysis every 5 min
- **TLE refresh**: re-fetches from CelesTrak every 4 h
