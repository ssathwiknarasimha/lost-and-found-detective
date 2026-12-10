import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, PackageSearch, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Button, Badge } from '../components/ui/primitives';
import { AgentActivityPanel } from '../components/AgentActivityPanel';
import { CampusMapVisual } from '../components/CampusMapVisual';
import { apiFetch } from '../lib/api';
import { scoreColor, statusColor } from '../lib/utils';

export function StudentDashboardPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/analytics').then(setAnalytics).catch(() => {});
    apiFetch<{ matches: any[] }>('/matches').then((r) => setMatches(r.matches.slice(0, 4))).catch(() => {});
    apiFetch<{ locations: any[] }>('/locations').then((r) => setLocations(r.locations)).catch(() => {});
  }, []);

  const s = analytics?.summary || {};

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Investigation Dashboard</h1>
            <p className="text-sm text-slate-400">Real-time multi-agent matching, live activity, and campus intelligence</p>
          </div>
          <div className="flex gap-2.5">
            <Link to="/report-lost">
              <Button size="sm"><PlusCircle className="h-4 w-4" /> Report Lost</Button>
            </Link>
            <Link to="/report-found">
              <Button size="sm" variant="secondary"><PackageSearch className="h-4 w-4" /> Report Found</Button>
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {[
            { label: 'Lost Items', val: s.totalLost ?? 0, cls: 'text-rose-400' },
            { label: 'Found Items', val: s.totalFound ?? 0, cls: 'text-sky-400' },
            { label: 'AI Matches', val: s.potentialMatches ?? 0, cls: 'text-cyan-300' },
            { label: 'Pending Claims', val: s.pendingVerifications ?? 0, cls: 'text-amber-300' },
            { label: 'Recovered', val: s.recoveredCount ?? 0, cls: 'text-emerald-400' },
            { label: 'Unresolved', val: s.unresolvedCount ?? 0, cls: 'text-slate-300' },
          ].map((k) => (
            <Card key={k.label} className="p-4">
              <div className={`text-2xl font-extrabold ${k.cls}`}>{k.val}</div>
              <div className="text-xs text-slate-400 mt-1">{k.label}</div>
            </Card>
          ))}
        </div>

        {/* Potential Match Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" /> Top AI-Identified Potential Matches
            </h2>
            <Link to="/matches" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              View all matches <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <Card key={m.id} className="space-y-3 hover:border-cyan-500/40">
                <div className="flex items-center justify-between">
                  <Badge className={statusColor(m.status)}>{m.status}</Badge>
                  <span className={`text-lg font-extrabold ${scoreColor(m.overall_score)}`}>{m.overall_score}%</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2.5 bg-slate-900/70 rounded-xl p-2">
                    <img src={m.lost_image || '/uploads/samples/lost-headphones.svg'} alt="" className="h-12 w-12 rounded-lg object-contain bg-slate-950" />
                    <div className="min-w-0">
                      <div className="text-[10px] text-rose-400 font-semibold">LOST</div>
                      <div className="text-xs font-semibold text-white truncate">{m.lost_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{m.lost_location}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 bg-slate-900/70 rounded-xl p-2">
                    <img src={m.found_image || '/uploads/samples/found-headphones.svg'} alt="" className="h-12 w-12 rounded-lg object-contain bg-slate-950" />
                    <div className="min-w-0">
                      <div className="text-[10px] text-emerald-400 font-semibold">FOUND</div>
                      <div className="text-xs font-semibold text-white truncate">{m.found_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{m.found_location}</div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2">{m.explanation}</p>
                <div className="flex justify-end gap-2 pt-1">
                  <Link to={`/matches/${m.id}`}>
                    <Button size="sm" variant="outline">Inspect Match</Button>
                  </Link>
                  {m.claim_id ? (
                    <Link to={`/verify/${m.claim_id}`}>
                      <Button size="sm"><ShieldCheck className="h-3.5 w-3.5" /> View Verification</Button>
                    </Link>
                  ) : (
                    <Link to={`/matches/${m.id}`}>
                      <Button size="sm"><ShieldCheck className="h-3.5 w-3.5" /> Verify Ownership</Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Agent Activity + Campus Map */}
        <div className="grid lg:grid-cols-2 gap-6">
          <AgentActivityPanel activities={analytics?.recentActivity || []} />
          <CampusMapVisual locations={locations} />
        </div>
      </div>
    </AppShell>
  );
}
