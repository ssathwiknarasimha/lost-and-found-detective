import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShieldCheck, Sparkles, ArrowLeft, Clock } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Badge, Button, Select } from '../components/ui/primitives';
import { MatchScoreBreakdown } from '../components/MatchScoreBreakdown';
import { AgentActivityPanel } from '../components/AgentActivityPanel';
import { apiFetch } from '../lib/api';
import { ITEM_CATEGORIES, scoreColor, statusColor } from '../lib/utils';

export function PotentialMatchesPage() {
  const [matches, setMatches] = useState<any[]>([]);
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('relevance');

  useEffect(() => {
    const params = new URLSearchParams({ category, sort });
    apiFetch<{ matches: any[] }>(`/matches?${params.toString()}`)
      .then((r) => setMatches(r.matches))
      .catch(() => {});
  }, [category, sort]);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cyan-400" /> AI Potential Matches
            </h1>
            <p className="text-sm text-slate-400">Ranked by multi-agent investigation confidence with explainable evidence</p>
          </div>
          <div className="flex gap-2">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-44">
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-40">
              <option value="relevance">Sort: Relevance</option>
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
            </Select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {matches.map((m) => (
            <Card key={m.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={statusColor(m.status)}>{m.status}</Badge>
                  <Badge className="bg-slate-800 text-slate-300 border-slate-700">{m.match_category}</Badge>
                </div>
                <span className={`text-2xl font-extrabold ${scoreColor(m.overall_score)}`}>{m.overall_score}%</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                  <div className="text-[10px] uppercase font-semibold text-rose-400 mb-1">Lost Item</div>
                  <img src={m.lost_image || '/uploads/samples/lost-headphones.svg'} alt="" className="h-24 w-full object-contain rounded bg-slate-950 mb-2" />
                  <div className="text-xs font-semibold text-white truncate">{m.lost_name}</div>
                  <div className="text-[11px] text-slate-400">{m.lost_location} • {m.date_lost}</div>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                  <div className="text-[10px] uppercase font-semibold text-emerald-400 mb-1">Found Item</div>
                  <img src={m.found_image || '/uploads/samples/found-headphones.svg'} alt="" className="h-24 w-full object-contain rounded bg-slate-950 mb-2" />
                  <div className="text-xs font-semibold text-white truncate">{m.found_name}</div>
                  <div className="text-[11px] text-slate-400">{m.found_location} • {m.date_found}</div>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                {[
                  { l: 'Img', v: m.image_score },
                  { l: 'Desc', v: m.description_score },
                  { l: 'Attr', v: m.attribute_score },
                  { l: 'Loc', v: m.location_score },
                  { l: 'Time', v: m.time_score },
                ].map((s) => (
                  <div key={s.l} className="rounded-lg bg-slate-900 border border-slate-800 py-1.5">
                    <div className="text-slate-400">{s.l}</div>
                    <div className="font-mono font-bold text-slate-200">{s.v}%</div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{m.explanation}</p>

              <div className="flex justify-end gap-2">
                <Link to={`/matches/${m.id}`}>
                  <Button variant="outline" size="sm">Match Details</Button>
                </Link>
                {m.claim_id ? (
                  <Link to={`/verify/${m.claim_id}`}>
                    <Button size="sm"><ShieldCheck className="h-3.5 w-3.5" /> Open Verification</Button>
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
    </AppShell>
  );
}

export function MatchDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [initiating, setInitiating] = useState(false);

  useEffect(() => {
    apiFetch(`/matches/${id}`).then(setData).catch(() => {});
  }, [id]);

  const initiateClaim = async () => {
    setInitiating(true);
    try {
      const res = await apiFetch<{ claimId?: string; claim?: { id: string } }>('/claims/initiate', {
        method: 'POST',
        body: JSON.stringify({ match_id: id }),
      });
      const cid = res.claimId || res.claim?.id;
      if (cid) navigate(`/verify/${cid}`);
    } finally {
      setInitiating(false);
    }
  };

  if (!data) {
    return (
      <AppShell>
        <div className="text-center py-20 text-slate-400 text-sm">Loading match investigation details...</div>
      </AppShell>
    );
  }

  const { match, lostItem, foundItem, lostImages, foundImages, lostAnalysis, foundAnalysis, activities, claim, history } = data;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Link to="/matches">
              <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /> Back</Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">Investigation Case #{match.id}</h1>
              <p className="text-xs text-slate-400">{match.match_category} • AI Mode: {match.ai_mode}</p>
            </div>
          </div>

          {claim ? (
            <Link to={`/verify/${claim.id}`}>
              <Button><ShieldCheck className="h-4 w-4" /> Continue Ownership Verification</Button>
            </Link>
          ) : (
            <Button onClick={initiateClaim} disabled={initiating}>
              <ShieldCheck className="h-4 w-4" />
              {initiating ? 'Generating Questions...' : 'Verify Ownership & Claim'}
            </Button>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30">LOST REPORT</Badge>
                <img src={lostImages?.[0]?.image_url || '/uploads/samples/lost-headphones.svg'} alt="" className="h-40 w-full object-contain rounded-xl bg-slate-950 p-2" />
                <div className="text-sm font-semibold text-white">{lostItem.item_name}</div>
                <div className="text-xs text-slate-400">{lostItem.location_name} • {lostItem.date_lost}</div>
                <p className="text-xs text-slate-300">{lostItem.description}</p>
                {lostAnalysis && (
                  <div className="text-[11px] text-cyan-300/90 bg-slate-900/70 rounded-lg p-2">
                    Image Detective: {lostAnalysis.primary_object} ({lostAnalysis.detected_colours?.join(', ')})
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30">FOUND REPORT</Badge>
                <img src={foundImages?.[0]?.image_url || '/uploads/samples/found-headphones.svg'} alt="" className="h-40 w-full object-contain rounded-xl bg-slate-950 p-2" />
                <div className="text-sm font-semibold text-white">{foundItem.item_name}</div>
                <div className="text-xs text-slate-400">{foundItem.location_name} • {foundItem.date_found}</div>
                <p className="text-xs text-slate-300">{foundItem.description}</p>
                {foundAnalysis && (
                  <div className="text-[11px] text-cyan-300/90 bg-slate-900/70 rounded-lg p-2">
                    Image Detective: {foundAnalysis.primary_object} ({foundAnalysis.detected_colours?.join(', ')})
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <MatchScoreBreakdown
              overall={match.overall_score}
              image={match.image_score}
              description={match.description_score}
              attributes={match.attribute_score}
              location={match.location_score}
              time={match.time_score}
              matchingAttributes={match.matching_attributes}
              conflictingAttributes={match.conflicting_attributes}
              explanation={match.explanation}
            />
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <AgentActivityPanel activities={activities} />
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" /> AI Investigation Timeline
            </h3>
            <div className="space-y-2.5">
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No status transitions recorded yet.</p>
              ) : (
                history.map((h: any) => (
                  <div key={h.id} className="flex items-start gap-3 text-xs border-l-2 border-blue-500/40 pl-3 py-1">
                    <div>
                      <div className="font-semibold text-slate-200">{h.new_status}</div>
                      <div className="text-slate-400">{h.notes}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{h.created_at}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
