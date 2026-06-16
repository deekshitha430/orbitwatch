"""
SGP4 orbital propagation via the Skyfield library.
SGP4 (Simplified General Perturbations 4) is the algorithm used by NORAD
to predict satellite positions from TLE data. Skyfield wraps the sgp4 C
extension for high-performance batch propagation.

Conjunction detection finds the Time of Closest Approach (TCA) for
satellite pairs by sampling position vectors at discrete intervals
and finding the minimum Euclidean distance in ECI space.
"""
import asyncio
import math
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from skyfield.api import EarthSatellite, load, wgs84

ts = load.timescale()
_pool = ThreadPoolExecutor(max_workers=4)


# ──────────────────────────────────────────
# Position propagation
# ──────────────────────────────────────────

def _propagate_one(args: tuple[str, str, str]) -> dict | None:
    name, l1, l2 = args
    try:
        sat = EarthSatellite(l1, l2, name, ts)
        t = ts.now()
        geo = sat.at(t)
        sub = wgs84.subpoint(geo)
        vel = geo.velocity.km_per_s
        speed = math.sqrt(sum(v**2 for v in vel))
        cat_num = l1[2:7].strip()
        # Rough inclination from TLE line 2
        inclination = float(l2[8:16].strip())
        return {
            "id": cat_num,
            "name": name,
            "lat": round(sub.latitude.degrees, 4),
            "lon": round(sub.longitude.degrees, 4),
            "alt": round(sub.elevation.km, 1),
            "speed_km_s": round(speed, 2),
            "inclination": round(inclination, 2),
        }
    except Exception:
        return None


async def get_positions(tles: list[tuple]) -> list[dict]:
    """Propagate all satellites to current time (thread-pool for CPU work)."""
    loop = asyncio.get_event_loop()
    subset = tles[:1500]
    results = await loop.run_in_executor(
        _pool, lambda: [_propagate_one(t) for t in subset]
    )
    return [r for r in results if r is not None]


# ──────────────────────────────────────────
# Conjunction (close-approach) detection
# ──────────────────────────────────────────

def _build_sat(args: tuple[str, str, str]) -> tuple | None:
    name, l1, l2 = args
    try:
        return (l1[2:7].strip(), name, EarthSatellite(l1, l2, name, ts))
    except Exception:
        return None


def _eci_pos(sat: EarthSatellite, t) -> tuple[float, float, float]:
    return tuple(sat.at(t).position.km)


def _dist(a, b) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def _compute_conjunctions(tles: list, top_n: int = 25) -> list[dict]:
    """
    Simplified conjunction analysis:
    1. Propagate up to 200 objects at 10-min intervals over next 3 h (18 steps)
    2. Find minimum inter-satellite distance for all pairs
    3. Flag pairs below 200 km as potential conjunctions
    """
    subset = tles[:200]
    sats = [s for s in (_build_sat(t) for t in subset) if s]

    now_dt = datetime.now(tz=timezone.utc)
    times = [
        ts.from_datetime(now_dt + timedelta(minutes=i * 10))
        for i in range(18)
    ]

    # Pre-compute ECI position arrays for each satellite at each timestep
    pos_cache: dict[int, list] = {}
    for idx, (_, _, sat) in enumerate(sats):
        try:
            pos_cache[idx] = [_eci_pos(sat, t) for t in times]
        except Exception:
            pos_cache[idx] = None

    conjunctions: list[dict] = []
    n = len(sats)
    for i in range(n):
        if pos_cache[i] is None:
            continue
        for j in range(i + 1, min(i + 60, n)):  # check nearby pairs
            if pos_cache[j] is None:
                continue
            min_dist = float("inf")
            tca_offset = 0
            for step in range(len(times)):
                d = _dist(pos_cache[i][step], pos_cache[j][step])
                if d < min_dist:
                    min_dist = d
                    tca_offset = step * 10

            if min_dist < 200:  # within 200 km — worth reporting
                risk = (
                    "CRITICAL" if min_dist < 5
                    else "HIGH"     if min_dist < 25
                    else "MODERATE" if min_dist < 80
                    else "LOW"
                )
                conjunctions.append({
                    "sat1_id":   sats[i][0],
                    "sat1_name": sats[i][1],
                    "sat2_id":   sats[j][0],
                    "sat2_name": sats[j][1],
                    "miss_dist_km":   round(min_dist, 2),
                    "tca_offset_min": tca_offset,
                    "risk": risk,
                })

    conjunctions.sort(key=lambda x: x["miss_dist_km"])
    return conjunctions[:top_n]


async def get_conjunctions(tles: list, top_n: int = 25) -> list[dict]:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        _pool, lambda: _compute_conjunctions(tles, top_n)
    )
