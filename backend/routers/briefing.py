import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from ..services.ai import stream_conjunction_briefing, stream_satellite_briefing

router = APIRouter(prefix="/api/briefing")


class ConjunctionBriefingRequest(BaseModel):
    sat1_id: str
    sat1_name: str
    sat2_id: str
    sat2_name: str
    miss_dist_km: float
    tca_offset_min: int
    risk: str


class SatBriefingRequest(BaseModel):
    sat_id: str
    name: str
    lat: float
    lon: float
    alt: float
    speed: float
    inclination: float


@router.post("/conjunction")
async def conjunction_briefing(req: ConjunctionBriefingRequest):
    async def generate():
        async for chunk in stream_conjunction_briefing(req.model_dump()):
            yield f"data: {json.dumps({'text': chunk})}\n\n"
        yield "data: {\"done\": true}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.post("/satellite")
async def satellite_briefing(req: SatBriefingRequest):
    async def generate():
        async for chunk in stream_satellite_briefing(req.model_dump()):
            yield f"data: {json.dumps({'text': chunk})}\n\n"
        yield "data: {\"done\": true}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
