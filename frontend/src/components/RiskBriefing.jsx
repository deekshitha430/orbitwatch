import { useEffect, useRef, useState } from 'react';
import { Bot, X, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { streamConjunctionBriefing, streamSatBriefing } from '../lib/api';

export default function RiskBriefing({ request, onClose }) {
  const [text, setText]       = useState('');
  const [done, setDone]       = useState(false);
  const [copied, setCopied]   = useState(false);
  const bottomRef             = useRef(null);

  useEffect(() => {
    if (!request) return;
    setText('');
    setDone(false);

    const fn = request.type === 'conjunction'
      ? streamConjunctionBriefing
      : streamSatBriefing;

    fn(
      request.type === 'conjunction'
        ? request.data
        : {
            sat_id:      request.data.id,
            name:        request.data.name,
            lat:         request.data.lat,
            lon:         request.data.lon,
            alt:         request.data.alt,
            speed:       request.data.speed_km_s,
            inclination: request.data.inclination,
          },
      (chunk) => setText((p) => p + chunk),
      () => setDone(true)
    );
  }, [request]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [text]);

  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!request) return null;

  const title = request.type === 'conjunction'
    ? `${request.data.sat1_name} × ${request.data.sat2_name}`
    : request.data.name;

  return (
    <div className="glass rounded-xl flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold text-slate-200">AI Risk Briefing</span>
          {!done && <span className="text-xs text-indigo-400 animate-pulse">● Generating</span>}
        </div>
        <div className="flex items-center gap-2">
          {done && (
            <button onClick={copy} className="text-slate-500 hover:text-slate-300 transition-colors">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
          <button onClick={onClose} className="text-slate-600 hover:text-slate-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-3 py-2 border-b border-white/5">
        <p className="text-xs text-slate-400 truncate font-mono">{title}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {text ? (
          <div className="prose prose-xs prose-invert max-w-none text-slate-300 leading-relaxed text-xs">
            <ReactMarkdown>{text}</ReactMarkdown>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-slate-600 text-xs">
            <span className="animate-pulse">●●●</span>
            <span>Contacting Claude…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
