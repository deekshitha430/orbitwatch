import { useState, Suspense } from 'react';
import { Satellite, AlertTriangle, RefreshCw, Radio } from 'lucide-react';
import Globe from './components/Globe';
import ConjunctionPanel from './components/ConjunctionPanel';
import SatPanel from './components/SatPanel';
import RiskBriefing from './components/RiskBriefing';
import useSatellites from './hooks/useSatellites';
import clsx from 'clsx';

function StatBadge({ label, value, color = 'text-slate-300' }) {
  return (
    <div className="flex flex-col items-center px-4">
      <span className={clsx('text-lg font-black', color)}>{value}</span>
      <span className="text-xs text-slate-600 mt-0.5">{label}</span>
    </div>
  );
}

export default function App() {
  const { satellites, conjunctions, stats, loading, error, lastUpdated, refresh } =
    useSatellites();

  const [selectedSat,  setSelectedSat]  = useState(null);
  const [briefRequest, setBriefRequest] = useState(null);

  const handleSatSelect = (sat) => {
    setSelectedSat(sat);
    setBriefRequest(null);
  };

  const handleConjSelect = (conj) => {
    setSelectedSat(null);
    setBriefRequest({ type: 'conjunction', data: conj });
  };

  const critCount = conjunctions.filter((c) => c.risk === 'CRITICAL').length;

  return (
    <div className="flex flex-col h-screen bg-[#020611] text-slate-100">

      {/* ── Top bar ── */}
      <header className="glass border-b border-white/5 shrink-0 px-5 py-2.5 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-indigo-400" />
            <span className="font-black text-sm tracking-tight text-slate-100">OrbitWatch</span>
          </div>
          <span className="text-slate-700 text-xs">|</span>
          <span className="text-xs text-slate-500">Satellite Collision Risk Tracker</span>
          {critCount > 0 && (
            <span className="risk-critical text-xs font-bold px-2 py-0.5 rounded-full pulse">
              ⚠ {critCount} CRITICAL
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 divide-x divide-white/5">
          <StatBadge label="Objects"      value={stats?.propagated  ?? '—'} />
          <StatBadge label="Conjunctions" value={stats?.critical_conjunctions + (stats?.high_conjunctions ?? 0) || '—'} color="text-orange-400" />
          <StatBadge label="LEO"  value={stats?.leo  ?? '—'} color="text-indigo-400" />
          <StatBadge label="GEO"  value={stats?.geo  ?? '—'} color="text-amber-400" />
        </div>

        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-slate-600">
              {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={refresh}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ── Main layout ── */}
      <div className="flex flex-1 min-h-0">

        {/* Left sidebar — Conjunction alerts */}
        <aside className="glass border-r border-white/5 w-64 shrink-0 flex flex-col z-10 overflow-hidden">
          <div className="px-3 py-2.5 border-b border-white/5 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
            <span className="text-xs font-bold text-slate-300">Conjunction Alerts</span>
            <span className="ml-auto text-xs text-slate-600">{conjunctions.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5">
            {loading ? (
              <div className="text-xs text-slate-600 text-center mt-6 animate-pulse">
                Computing orbits…
              </div>
            ) : error ? (
              <div className="text-xs text-red-400 text-center mt-6 px-2">
                {error}
              </div>
            ) : (
              <ConjunctionPanel
                conjunctions={conjunctions}
                onSelect={handleConjSelect}
              />
            )}
          </div>

          {/* Legend */}
          <div className="border-t border-white/5 px-3 py-2.5 space-y-1.5">
            <p className="text-xs text-slate-600 font-semibold mb-1">ORBIT REGIME</p>
            {[
              ['dot-leo', 'LEO  < 600 km'],
              ['dot-sso', 'LEO+ 600–2 000 km'],
              ['dot-meo', 'MEO  2 000–35 000 km'],
              ['dot-geo', 'GEO  > 35 000 km'],
              ['dot-risk','High-risk object'],
            ].map(([cls, lbl]) => (
              <div key={lbl} className="flex items-center gap-2">
                <span className={clsx('w-2 h-2 rounded-full shrink-0', cls)} />
                <span className="text-xs text-slate-500">{lbl}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Globe canvas — fills remaining space */}
        <div className="flex-1 relative">
          <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">
              Loading Three.js renderer…
            </div>
          }>
            <Globe
              satellites={satellites}
              conjunctions={conjunctions}
              onSelect={handleSatSelect}
            />
          </Suspense>

          {loading && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 glass rounded-full px-4 py-1.5 text-xs text-slate-400 animate-pulse">
              Fetching TLE data from CelesTrak…
            </div>
          )}

          {/* Satellite count overlay */}
          {satellites.length > 0 && (
            <div className="absolute bottom-4 left-4 glass rounded-lg px-3 py-1.5 text-xs text-slate-400 flex items-center gap-2">
              <Satellite className="w-3 h-3 text-indigo-400" />
              {satellites.length.toLocaleString()} objects tracked live
            </div>
          )}
        </div>

        {/* Right panel — satellite detail + AI briefing */}
        {(selectedSat || briefRequest) && (
          <aside className="glass border-l border-white/5 w-72 shrink-0 flex flex-col z-10 p-3 gap-3 overflow-hidden">
            {selectedSat && !briefRequest && (
              <SatPanel
                satellite={selectedSat}
                onClose={() => setSelectedSat(null)}
                onBrief={(req) => setBriefRequest(req)}
              />
            )}
            {briefRequest && (
              <RiskBriefing
                request={briefRequest}
                onClose={() => {
                  setBriefRequest(null);
                  setSelectedSat(null);
                }}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
