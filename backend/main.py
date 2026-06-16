"""
OrbitWatch backend — FastAPI + SGP4 orbital propagation + Claude AI risk briefings.

Background loop:
  Every 60 s → propagate all TLEs to current time → update position cache
  Every 5 min → run conjunction detection → update close-approach cache
  Every 4 h   → re-fetch TLE data from CelesTrak (handled in tle_fetcher.py)
"""
import asyncio
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .services.tle_fetcher import fetch_tles
from .services.propagator import get_positions, get_conjunctions
from .state import app_state
from .routers.satellites import router as sat_router
from .routers.briefing import router as brief_router


async def position_loop():
    """Refresh satellite positions every 60 seconds."""
    while True:
        try:
            if not app_state["tles"]:
                app_state["tles"] = await fetch_tles()
            app_state["satellites"] = await get_positions(app_state["tles"])
            app_state["updated_at"] = datetime.utcnow().isoformat() + "Z"
            print(f"Positions updated — {len(app_state['satellites'])} objects")
        except Exception as e:
            print(f"Position loop error: {e}")
        await asyncio.sleep(60)


async def conjunction_loop():
    """Re-run conjunction analysis every 5 minutes (CPU-intensive)."""
    while True:
        try:
            if app_state["tles"]:
                app_state["conjunctions"] = await get_conjunctions(app_state["tles"])
                app_state["conj_updated_at"] = datetime.utcnow().isoformat() + "Z"
                crits = sum(1 for c in app_state["conjunctions"] if c["risk"] == "CRITICAL")
                print(f"Conjunctions updated — {len(app_state['conjunctions'])} flagged, {crits} critical")
        except Exception as e:
            print(f"Conjunction loop error: {e}")
        await asyncio.sleep(300)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initial data load
    print("Fetching TLE data from CelesTrak…")
    app_state["tles"] = await fetch_tles()
    app_state["satellites"] = await get_positions(app_state["tles"])
    app_state["updated_at"] = datetime.utcnow().isoformat() + "Z"
    app_state["conjunctions"] = await get_conjunctions(app_state["tles"])
    app_state["conj_updated_at"] = datetime.utcnow().isoformat() + "Z"
    print("Initial load complete. Starting background loops.")

    asyncio.create_task(position_loop())
    asyncio.create_task(conjunction_loop())
    yield


app = FastAPI(title="OrbitWatch API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sat_router)
app.include_router(brief_router)


@app.get("/health")
def health():
    return {
        "ok": True,
        "tracked": len(app_state["satellites"]),
        "conjunctions": len(app_state["conjunctions"]),
    }
