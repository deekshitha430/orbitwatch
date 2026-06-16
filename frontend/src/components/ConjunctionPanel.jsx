import { AlertTriangle, Zap, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

const RISK_LABELS = {
  CRITICAL: { cls: 'risk-critical', icon: '🔴', pulse: true },
  HIGH:     { cls: 'risk-high',     icon: '🟠', pulse: false },
  MODERATE: { cls: 'risk-moderate', icon: '🟡', pulse: false },
  LOW:      { cls: 'risk-low',      icon: '🟢', pulse: false },
};

export default function ConjunctionPanel({ conjunctions, onSelect }) {
  if (!conjunctions.length) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-slate-600 text-xs gap-2">
        <Zap className="w-5 h-5" />
        No conjunctions detected yet
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 overflow-y-auto max-h-full pr-1">
      {conjunctions.map((c, i) => {
        const meta = RISK_LABELS[c.risk] ?? RISK_LABELS.LOW;
        return (
          <button
            key={`${c.sat1_id}-${c.sat2_id}`}
            onClick={() => onSelect(c)}
            className={clsx(
              'w-full text-left p-2.5 rounded-lg border transition-all hover:brightness-125 hover:scale-[1.01]',
              meta.cls
            )}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={clsx('text-xs font-bold tracking-wide', meta.pulse && 'pulse')}>
                {meta.icon} {c.risk}
              </span>
              <span className="text-xs opacity-70">{c.miss_dist_km} km</span>
            </div>
            <div className="text-xs opacity-80 truncate">{c.sat1_name}</div>
            <div className="text-xs opacity-60 truncate">↔ {c.sat2_name}</div>
            <div className="text-xs opacity-50 mt-1">TCA in {c.tca_offset_min} min</div>
          </button>
        );
      })}
    </div>
  );
}
