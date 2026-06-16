from fastapi import APIRouter
from ..state import app_state

router = APIRouter(prefix="/api")


@router.get("/satellites")
async def get_satellites():
    """Current positions of all tracked objects propagated via SGP4."""
    return {
        "count": len(app_state["satellites"]),
        "updated_at": app_state["updated_at"],
        "satellites": app_state["satellites"],
    }


@router.get("/conjunctions")
async def get_conjunctions():
    """Top close-approach pairs detected over the next 3 hours."""
    return {
        "count": len(app_state["conjunctions"]),
        "updated_at": app_state["conj_updated_at"],
        "conjunctions": app_state["conjunctions"],
    }


@router.get("/stats")
async def get_stats():
    tles = app_state["tles"]
    sats = app_state["satellites"]
    leo  = sum(1 for s in sats if s["alt"] < 2000)
    meo  = sum(1 for s in sats if 2000 <= s["alt"] < 35786)
    geo  = sum(1 for s in sats if s["alt"] >= 35786)
    return {
        "total_objects": len(tles),
        "propagated": len(sats),
        "leo": leo,
        "meo": meo,
        "geo": geo,
        "critical_conjunctions": sum(
            1 for c in app_state["conjunctions"] if c["risk"] == "CRITICAL"
        ),
        "high_conjunctions": sum(
            1 for c in app_state["conjunctions"] if c["risk"] == "HIGH"
        ),
    }
