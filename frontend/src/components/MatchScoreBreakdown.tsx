import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { ProgressBar } from './ui/primitives';
import { scoreColor } from '../lib/utils';

export function MatchScoreBreakdown({
  overall,
  image,
  description,
  attributes,
  location,
  time,
  matchingAttributes = [],
  conflictingAttributes = [],
  explanation,
}: {
  overall: number;
  image: number;
  description: number;
  attributes: number;
  location: number;
  time: number;
  matchingAttributes?: string[];
  conflictingAttributes?: string[];
  explanation?: string;
}) {
  const metrics = [
    { label: 'Image Similarity (35%)', value: image, color: 'bg-cyan-400' },
    { label: 'Description Semantic (25%)', value: description, color: 'bg-blue-500' },
    { label: 'Item Attributes (20%)', value: attributes, color: 'bg-indigo-400' },
    { label: 'Location Proximity (10%)', value: location, color: 'bg-emerald-400' },
    { label: 'Time Compatibility (10%)', value: time, color: 'bg-sky-400' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-slate-900/70 border border-slate-800 p-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400">Investigation Confidence</p>
          <p className="text-xs text-slate-500 mt-0.5">Weighted multi-agent evidence score (not ownership proof)</p>
        </div>
        <div className={`text-3xl font-extrabold ${scoreColor(overall)}`}>{overall}%</div>
      </div>

      <div className="space-y-2.5">
        {metrics.map((m) => (
          <div key={m.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">{m.label}</span>
              <span className="font-mono font-semibold text-slate-200">{m.value}%</span>
            </div>
            <ProgressBar value={m.value} colorClass={m.color} />
          </div>
        ))}
      </div>

      {explanation && (
        <div className="rounded-xl bg-blue-950/30 border border-blue-500/20 p-3.5 text-xs text-slate-200 leading-relaxed">
          <span className="font-semibold text-cyan-300">Explainable AI Summary: </span>
          {explanation}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/20 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Matching Attributes
          </div>
          {matchingAttributes.length ? (
            <ul className="space-y-1 text-xs text-slate-300">
              {matchingAttributes.map((a, i) => (
                <li key={i}>• {a}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">None recorded</p>
          )}
        </div>

        <div className="rounded-xl bg-amber-950/20 border border-amber-500/20 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            Conflicting Attributes
          </div>
          {conflictingAttributes.length ? (
            <ul className="space-y-1 text-xs text-slate-300">
              {conflictingAttributes.map((a, i) => (
                <li key={i}>• {a}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-400/80">No conflicts detected</p>
          )}
        </div>
      </div>
    </div>
  );
}
