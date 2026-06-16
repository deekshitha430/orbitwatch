import os
import anthropic

client = anthropic.AsyncAnthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

CONJUNCTION_PROMPT = """\
You are a space situational awareness analyst at a satellite operations center.

A potential conjunction (close approach) has been detected:
- Object 1: {sat1_name} (NORAD #{sat1_id})
- Object 2: {sat2_name} (NORAD #{sat2_id})
- Estimated Miss Distance: {miss_dist_km} km
- Time to Closest Approach: {tca_offset_min} minutes
- Risk Level: {risk}

Write a concise risk briefing (3-4 short paragraphs) covering:
1. What these two objects are and why this conjunction matters
2. What the miss distance means operationally (context: ISS maneuvers at >1 km; debris collisions happen at <100 m)
3. What actions operators should consider right now
4. Confidence level and key uncertainties (TLE age, atmospheric drag variability)

Write clearly for a non-specialist mission director. No bullet points — prose only."""

SAT_PROMPT = """\
You are a space situational awareness analyst.

Satellite profile:
- Name: {name} (NORAD #{sat_id})
- Current Altitude: {alt} km
- Ground Track: {lat}°, {lon}°
- Orbital Speed: {speed} km/s
- Inclination: {inclination}°

Write a 2-paragraph briefing:
1. What this object is, what it does, and what orbit regime it occupies (LEO/MEO/GEO/polar/SSO)
2. Current collision risk environment for this altitude — what debris populations and active satellites share this shell, and what operators in this regime typically monitor

Be specific and technical but accessible."""


async def stream_conjunction_briefing(data: dict):
    prompt = CONJUNCTION_PROMPT.format(**data)
    async with client.messages.stream(
        model="claude-sonnet-4-6",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        async for text in stream.text_stream:
            yield text


async def stream_satellite_briefing(data: dict):
    prompt = SAT_PROMPT.format(**data)
    async with client.messages.stream(
        model="claude-sonnet-4-6",
        max_tokens=400,
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        async for text in stream.text_stream:
            yield text
