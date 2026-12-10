import { MapPin } from 'lucide-react';
import { Card } from './ui/primitives';

export function CampusMapVisual({ locations }: { locations: any[] }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <MapPin className="h-4 w-4 text-cyan-400" />
            Campus Location Intelligence Map
          </h3>
          <p className="text-xs text-slate-400">Zone-level lost &amp; found hotspots (private coordinates masked)</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Lost</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Found</span>
        </div>
      </div>

      <div className="relative w-full h-72 rounded-xl bg-[#070D1F] border border-slate-800 overflow-hidden cyber-grid">
        {locations.map((loc) => (
          <div
            key={loc.id}
            style={{ left: `${loc.map_x}%`, top: `${loc.map_y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
          >
            <div className="flex flex-col items-center">
              <div className="h-7 px-2 rounded-lg bg-slate-900/95 border border-blue-500/40 shadow-lg flex items-center gap-1.5 text-[11px] font-semibold text-slate-100 group-hover:border-cyan-400 transition">
                <span>{loc.building_code}</span>
                {loc.lost_count > 0 && (
                  <span className="px-1 rounded bg-rose-500/20 text-rose-300 text-[10px]">{loc.lost_count}L</span>
                )}
                {loc.found_count > 0 && (
                  <span className="px-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">{loc.found_count}F</span>
                )}
              </div>
              <span className="mt-1 text-[10px] text-slate-400 bg-slate-950/80 px-1.5 rounded opacity-80 group-hover:opacity-100">
                {loc.name}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
