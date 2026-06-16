"""Shared in-memory state updated by the background refresh loop."""

app_state: dict = {
    "tles": [],
    "satellites": [],
    "conjunctions": [],
    "updated_at": None,
    "conj_updated_at": None,
}
