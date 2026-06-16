import { Satellite, X, Globe, Gauge, ArrowUpCircle, Navigation } from 'lucide-react';
import clsx from 'clsx';

function altRegime(alt) {
  if (alt < 600)    return { label: 'LEO',  color: 'text-indigo-400' };
  if (alt < 2000)   return { label: 'LEO+', color: 'text-cyan-400' };
  if (alt < 35000)  return { label: 'MEO',  color: 'text-emerald-400' };
  return               { label: 'GEO',  color: 'text-amber-400' };
}

export default function SatPanel({ satellite, onClose, onBrief }) {
  if (!satellite) return null;
  const regime = altRegime(satellite.alt);

  return (
    <div className="glass rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Satellite className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-bold text-slate-100 truncate max-w-[180px]">
            {satellite.name}
          </span>
        </div>
        <button onClick={onClose} className="text-slate-600 hover:text-slate-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="text-xs text-slate-500 font-mono">NORAD #{satellite.id}</div>

      <div className="grid grid-cols-2 gap-2">
        <Stat icon={<ArrowUpCircle className="w-3.5 h-3.5" />} label="Altitude" value={`${satellite.alt.toLocaleString()} km`} />
        <Stat icon={<Gauge className="w-3.5 h-3.5" />}         label="Speed"    value={`${satellite.speed_km_s} km/s`} />
        <Stat icon={<Globe className="w-3.5 h-3.5" />}         label="Lat"      value={`${satellite.lat}°`} />
        <Stat icon={<Navigation className="w-3.5 h-3.5" />}    label="Lon"      value={`${satellite.lon}°`} />
      </div>

      <div className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-slate-900/60 border border-slate-800">
        <span className={clsx('text-xs font-bold', regime.color)}>{regime.label}</span>
        <span className="text-xs text-slate-500">·</span>
        <span className="text-xs text-slate-400">Inclination {satellite.inclination}°</span>
      </div>

      <button
        onClick={() => onBrief({ type: 'satellite', data: satellite })}
        className="w-full py-2 rounded-lg bg-indigo-600/20 border border-indigo-600/40 text-indigo-300 text-xs font-semibold hover:bg-indigo-600/30 transition-colors"
      >
        Generate AI Risk Briefing →
      </button>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-lg px-2.5 py-2">
      <div className="flex items-center gap-1 text-slate-500 mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <div className="text-sm font-semibold text-slate-200">{value}</div>
    </div>
  );
}
