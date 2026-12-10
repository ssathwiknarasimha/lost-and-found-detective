import React, { useEffect, useState } from 'react';
import { ShieldAlert, Flag, CheckCircle2, XCircle, MapPin, PackageCheck, Sliders } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Badge, Button, Input, Select } from '../components/ui/primitives';
import { CampusMapVisual } from '../components/CampusMapVisual';
import { apiFetch } from '../lib/api';
import { statusColor } from '../lib/utils';

export function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [weights, setWeights] = useState({ image: 35, description: 25, attributes: 20, location: 10, time: 10 });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch('/analytics').then(setAnalytics).catch(() => {});
    apiFetch<{ users: any[] }>('/admin/users').then((r) => setUsers(r.users)).catch(() => {});
    apiFetch<{ weights: any }>('/admin/weights').then((r) => setWeights(r.weights)).catch(() => {});
    apiFetch<{ actions: any[] }>('/admin/audit-logs').then((r) => setAuditLogs(r.actions)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const saveWeights = async () => {
    try {
      await apiFetch('/admin/weights', { method: 'PUT', body: JSON.stringify(weights) });
      setMsg('Matching weights saved.');
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const toggleUserRole = async (id: string, role: string) => {
    await apiFetch(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ role }) });
    load();
  };

  const s = analytics?.summary || {};

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-purple-400" /> Administrator &amp; Coordinator Console
          </h1>
          <p className="text-sm text-slate-400">Manage claims, matching weights, users, and investigation audit logs</p>
        </div>

        {msg && <div className="rounded-xl bg-blue-500/15 border border-blue-500/30 p-3 text-xs text-cyan-200">{msg}</div>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><div className="text-2xl font-bold text-rose-400">{s.totalLost ?? 0}</div><div className="text-xs text-slate-400">Lost Reports</div></Card>
          <Card><div className="text-2xl font-bold text-sky-400">{s.totalFound ?? 0}</div><div className="text-xs text-slate-400">Found Reports</div></Card>
          <Card><div className="text-2xl font-bold text-purple-400">{s.pendingVerifications ?? 0}</div><div className="text-xs text-slate-400">Pending Verifications</div></Card>
          <Card><div className="text-2xl font-bold text-emerald-400">{s.recoveredCount ?? 0}</div><div className="text-xs text-slate-400">Recovered Items</div></Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Configurable Matching Weights */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" /> Matching Engine Weights (Sum = 100%)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(weights).map(([k, v]) => (
                <div key={k} className="space-y-1">
                  <label className="text-xs capitalize text-slate-400">{k} (%)</label>
                  <Input
                    type="number"
                    value={v}
                    onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
            <Button size="sm" onClick={saveWeights}>Update Engine Weights</Button>
          </Card>

          {/* Users Management */}
          <Card className="space-y-3">
            <h3 className="text-sm font-semibold text-white">User &amp; Role Management</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{u.full_name}</div>
                    <div className="text-slate-400 truncate">{u.email}</div>
                  </div>
                  <Select
                    value={u.role}
                    onChange={(e) => toggleUserRole(u.id, e.target.value)}
                    className="w-32 py-1 text-xs"
                  >
                    <option value="student">student</option>
                    <option value="coordinator">coordinator</option>
                    <option value="admin">admin</option>
                  </Select>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Administrator Override &amp; Action Audit Log</h3>
          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No admin actions recorded yet.</p>
            ) : (
              auditLogs.map((a) => (
                <div key={a.id} className="flex justify-between items-center text-xs border-b border-slate-800 pb-2">
                  <div>
                    <Badge className="bg-purple-500/15 text-purple-300 border-purple-500/30 mr-2">{a.action_type}</Badge>
                    <span className="text-slate-200">{a.reason}</span>
                  </div>
                  <span className="text-slate-500">{a.admin_name || a.admin_user_id} • {a.created_at}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

export function ManageReportsPage() {
  const [items, setItems] = useState<any[]>([]);

  const load = () => {
    apiFetch<{ lost: any[]; found: any[] }>('/items?type=all&mine=false')
      .then((r) => setItems([...r.lost, ...r.found]))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toggleFlag = async (item: any) => {
    await apiFetch(`/admin/items/${item.item_type}/${item.id}/flag`, {
      method: 'POST',
      body: JSON.stringify({ flagged: !item.is_flagged, reason: 'Admin review flag toggled' }),
    });
    load();
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white">Manage All Lost &amp; Found Reports</h1>
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={item.images?.[0]?.image_url || '/uploads/samples/lost-headphones.svg'} alt="" className="h-14 w-14 rounded-xl bg-slate-950 object-contain p-1" />
                <div>
                  <div className="flex items-center gap-2">
                    <Badge className={item.item_type === 'lost' ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' : 'bg-sky-500/15 text-sky-300 border-sky-500/30'}>
                      {item.item_type.toUpperCase()}
                    </Badge>
                    <Badge className={statusColor(item.status)}>{item.status}</Badge>
                    {item.is_flagged ? <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40">FLAGGED</Badge> : null}
                  </div>
                  <div className="text-sm font-semibold text-white mt-1">{item.item_name}</div>
                  <div className="text-xs text-slate-400">{item.category} • {item.location_name} • Reporter: {item.reporter_name || item.user_id}</div>
                </div>
              </div>
              <Button size="sm" variant={item.is_flagged ? 'danger' : 'outline'} onClick={() => toggleFlag(item)}>
                <Flag className="h-3.5 w-3.5" /> {item.is_flagged ? 'Unflag' : 'Flag Suspicious'}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

export function ManageClaimsPage() {
  const [claims, setClaims] = useState<any[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const load = () => {
    apiFetch<{ claims: any[] }>('/claims').then((r) => setClaims(r.claims)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (claimId: string, decision: 'CLAIM APPROVED' | 'CLAIM REJECTED') => {
    const reason = reasons[claimId] || (decision === 'CLAIM APPROVED' ? 'Verified by Administrator' : 'Insufficient ownership proof');
    await apiFetch(`/admin/claims/${claimId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, reason }),
    });
    load();
  };

  const recordHandover = async (claimId: string) => {
    await apiFetch(`/claims/${claimId}/handover`, { method: 'POST' });
    load();
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white">Manage Ownership Claims &amp; Handovers</h1>
        <div className="space-y-4">
          {claims.map((c) => (
            <Card key={c.id} className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusColor(c.status)}>{c.status}</Badge>
                    <span className="text-sm font-semibold text-white">{c.lost_item_name}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Claimant: {c.claimant_name || c.claimant_user_id} • Match Score: {c.overall_score}% • AI Verification Confidence: {c.verification_confidence ?? 'Pending'}%
                  </p>
                </div>
                {c.ai_recommendation && (
                  <Badge className="bg-blue-500/15 text-cyan-300 border-blue-500/30">
                    AI Recommendation: {c.ai_recommendation}
                  </Badge>
                )}
              </div>

              {c.ai_explanation && <p className="text-xs text-slate-300 bg-slate-900/70 rounded-xl p-3">{c.ai_explanation}</p>}

              {c.status !== 'RECOVERED' && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <Input
                    placeholder="Admin decision / override reason..."
                    value={reasons[c.id] || ''}
                    onChange={(e) => setReasons({ ...reasons, [c.id]: e.target.value })}
                  />
                  <Button size="sm" onClick={() => decide(c.id, 'CLAIM APPROVED')}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => decide(c.id, 'CLAIM REJECTED')}>
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                  {c.status === 'CLAIM APPROVED' && (
                    <Button size="sm" variant="secondary" onClick={() => recordHandover(c.id)}>
                      <PackageCheck className="h-3.5 w-3.5 text-emerald-400" /> Record Handover
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

export function ManageLocationsPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', building_code: '', zone: 'Academic Core', map_x: 50, map_y: 50, description: '' });

  const load = () => {
    apiFetch<{ locations: any[] }>('/locations').then((r) => setLocations(r.locations)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const addLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/locations', { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', building_code: '', zone: 'Academic Core', map_x: 50, map_y: 50, description: '' });
    load();
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <MapPin className="h-6 w-6 text-cyan-400" /> Manage Campus Locations
        </h1>

        <CampusMapVisual locations={locations} />

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1 space-y-3">
            <h3 className="text-sm font-semibold text-white">Add New Campus Zone</h3>
            <form onSubmit={addLocation} className="space-y-3">
              <Input required placeholder="Location Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Input required placeholder="Code (e.g. GYM)" value={form.building_code} onChange={(e) => setForm({ ...form, building_code: e.target.value })} />
                <Input required placeholder="Zone" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" placeholder="Map X (0-100)" value={form.map_x} onChange={(e) => setForm({ ...form, map_x: Number(e.target.value) })} />
                <Input type="number" placeholder="Map Y (0-100)" value={form.map_y} onChange={(e) => setForm({ ...form, map_y: Number(e.target.value) })} />
              </div>
              <Input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <Button type="submit" className="w-full">Add Location</Button>
            </form>
          </Card>

          <Card className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Configured Campus Locations ({locations.length})</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {locations.map((l) => (
                <div key={l.id} className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-white">
                    <span>{l.name} ({l.building_code})</span>
                    <span className="text-cyan-400">{l.zone}</span>
                  </div>
                  <p className="text-slate-400">{l.description}</p>
                  <p className="text-[11px] text-slate-500">Lost: {l.lost_count} • Found: {l.found_count}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
