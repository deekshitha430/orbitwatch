"""
Downloads Two-Line Element (TLE) sets from CelesTrak.
TLEs are the standard orbital data format used by NORAD/Space-Track.
We fetch two groups: active payloads + resident space objects (debris).
Cache is refreshed every 4 hours to stay current without hammering CelesTrak.
"""
import httpx
from datetime import datetime, timedelta

# CelesTrak public TLE feeds — no API key required
GROUPS = {
    "active":   "https://celestrak.org/pub/TLE/active.txt",
    "stations": "https://celestrak.org/pub/TLE/stations.txt",
    "debris":   "https://celestrak.org/pub/TLE/cosmos-2251-debris.txt",
    "iridium":  "https://celestrak.org/pub/TLE/iridium-NEXT.txt",
}

_cache: dict = {"tles": [], "fetched_at": None}
CACHE_TTL = timedelta(hours=4)


def _parse_tle_block(text: str) -> list[tuple[str, str, str]]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    result = []
    for i in range(0, len(lines) - 2, 3):
        n, l1, l2 = lines[i], lines[i + 1], lines[i + 2]
        if l1.startswith("1 ") and l2.startswith("2 "):
            result.append((n, l1, l2))
    return result


async def fetch_tles(force: bool = False) -> list[tuple[str, str, str]]:
    """Return cached (name, line1, line2) tuples, refreshing every 4 h."""
    now = datetime.utcnow()
    if (
        not force
        and _cache["fetched_at"]
        and (now - _cache["fetched_at"]) < CACHE_TTL
        and _cache["tles"]
    ):
        return _cache["tles"]

    tles: list[tuple[str, str, str]] = []
    async with httpx.AsyncClient(timeout=30) as client:
        for name, url in GROUPS.items():
            try:
                r = await client.get(url)
                r.raise_for_status()
                tles.extend(_parse_tle_block(r.text))
                print(f"  ✓ {name}: {len(_parse_tle_block(r.text))} TLEs")
            except Exception as e:
                print(f"  ✗ {name}: {e}")

    _cache["tles"] = tles
    _cache["fetched_at"] = now
    print(f"TLE refresh complete — {len(tles)} objects tracked")
    return tles
