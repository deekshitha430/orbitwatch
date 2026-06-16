const BASE = import.meta.env.VITE_API_URL ?? '';

export async function fetchSatellites() {
  const r = await fetch(`${BASE}/api/satellites`);
  if (!r.ok) throw new Error(`satellites ${r.status}`);
  return r.json();
}

export async function fetchConjunctions() {
  const r = await fetch(`${BASE}/api/conjunctions`);
  if (!r.ok) throw new Error(`conjunctions ${r.status}`);
  return r.json();
}

export async function fetchStats() {
  const r = await fetch(`${BASE}/api/stats`);
  if (!r.ok) throw new Error(`stats ${r.status}`);
  return r.json();
}

export async function streamConjunctionBriefing(data, onChunk, onDone) {
  const r = await fetch(`${BASE}/api/briefing/conjunction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const line of dec.decode(value, { stream: true }).split('\n')) {
      if (!line.startsWith('data: ')) continue;
      try {
        const evt = JSON.parse(line.slice(6));
        if (evt.text) onChunk(evt.text);
        if (evt.done) { onDone(); return; }
      } catch {}
    }
  }
  onDone();
}

export async function streamSatBriefing(data, onChunk, onDone) {
  const r = await fetch(`${BASE}/api/briefing/satellite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const line of dec.decode(value, { stream: true }).split('\n')) {
      if (!line.startsWith('data: ')) continue;
      try {
        const evt = JSON.parse(line.slice(6));
        if (evt.text) onChunk(evt.text);
        if (evt.done) { onDone(); return; }
      } catch {}
    }
  }
  onDone();
}
