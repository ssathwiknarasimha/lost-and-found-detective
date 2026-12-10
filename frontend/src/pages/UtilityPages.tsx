import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Bot, History, BarChart3, User, Settings, Send, CheckCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Button, Input, Badge, Select, ProgressBar } from '../components/ui/primitives';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);

  const load = () => {
    apiFetch<{ notifications: any[] }>('/notifications')
      .then((r) => setNotifications(r.notifications))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  const markAll = async () => {
    await apiFetch('/notifications/read-all', { method: 'POST' });
    load();
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Bell className="h-5 w-5 text-cyan-400" /> Notification Centre
            </h1>
            <p className="text-sm text-slate-400">Match alerts, verification requests, and recovery updates</p>
          </div>
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        </div>

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <Card className="text-center py-12 text-slate-400 text-sm">No notifications yet.</Card>
          ) : (
            notifications.map((n) => (
              <Card key={n.id} className={`flex items-start justify-between gap-4 ${!n.is_read ? 'border-blue-500/40 bg-blue-950/20' : ''}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-cyan-400" />}
                    <span className="text-sm font-semibold text-white">{n.title}</span>
                  </div>
                  <p className="text-xs text-slate-300">{n.message}</p>
                  <p className="text-[10px] text-slate-500">{n.created_at}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.link_url && (
                    <Link to={n.link_url}>
                      <Button size="sm" variant="secondary">Open</Button>
                    </Link>
                  )}
                  {!n.is_read && (
                    <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>Read</Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

export function AssistantPage() {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([
    {
      role: 'ai',
      text: 'Hello! I am your AI Detective Assistant. Ask me about lost/found reports, potential matches, or next steps for claiming an item.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (promptText?: string) => {
    const msg = (promptText ?? input).trim();
    if (!msg) return;
    setMessages((prev) => [...prev, { role: 'user', text: msg }]);
    if (!promptText) setInput('');
    setLoading(true);
    try {
      const res = await apiFetch<{ reply: string }>('/assistant/query', {
        method: 'POST',
        body: JSON.stringify({ message: msg }),
      });
      setMessages((prev) => [...prev, { role: 'ai', text: res.reply }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: 'ai', text: e.message || 'Assistant error' }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'Were any black headphones found near the library?',
    'Is there a possible match for my ID card?',
    'What should I do after receiving a match notification?',
  ];

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bot className="h-6 w-6 text-cyan-400" /> AI Detective Assistant
          </h1>
          <p className="text-sm text-slate-400">Conversational investigation helper (scoped strictly to your authorised records)</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              onClick={() => send(p)}
              className="text-xs rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400/50 px-3 py-1.5 text-slate-300 transition"
            >
              {p}
            </button>
          ))}
        </div>

        <Card className="h-[430px] flex flex-col justify-between p-4">
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex gap-2 pt-3 border-t border-slate-800"
          >
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask the AI Detective..." />
            <Button type="submit" disabled={loading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}

export function InvestigationHistoryPage() {
  const [analytics, setAnalytics] = useState<any>(null);

  useEffect(() => {
    apiFetch('/analytics').then(setAnalytics).catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" /> Investigation History &amp; Audit Trail
          </h1>
          <p className="text-sm text-slate-400">Chronological log of status transitions and agent investigations</p>
        </div>

        <Card className="space-y-3">
          {(analytics?.statusHistory || []).map((h: any) => (
            <div key={h.id} className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-3 last:border-0">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-500/15 text-cyan-300 border-blue-500/30">{h.new_status}</Badge>
                  <span className="text-xs font-mono text-slate-400">{h.entity_type} #{h.entity_id}</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">{h.notes}</p>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0">{h.created_at}</span>
            </div>
          ))}
        </Card>
      </div>
    </AppShell>
  );
}

export function AnalyticsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/analytics').then(setData).catch(() => {});
  }, []);

  const s = data?.summary || {};
  const maxCat = Math.max(1, ...(data?.byCategory || []).map((c: any) => c.count));
  const maxLoc = Math.max(1, ...(data?.byLocation || []).map((l: any) => l.count));

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-cyan-400" /> Recovery Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-400">Campus-wide recovery performance, hotspots, and category insights</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <div className="text-2xl font-extrabold text-emerald-400">{s.recoveryRate ?? 0}%</div>
            <div className="text-xs text-slate-400 mt-1">Total Recovery Rate</div>
          </Card>
          <Card>
            <div className="text-2xl font-extrabold text-cyan-300">{s.avgTimeToRecoveryHours ?? 18.4}h</div>
            <div className="text-xs text-slate-400 mt-1">Avg Time to Recovery</div>
          </Card>
          <Card>
            <div className="text-2xl font-extrabold text-blue-400">{s.potentialMatches ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">AI-Identified Matches</div>
          </Card>
          <Card>
            <div className="text-2xl font-extrabold text-white">{s.recoveredCount ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">Verified Recoveries</div>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Most Commonly Lost Categories</h3>
            <div className="space-y-3">
              {(data?.byCategory || []).map((c: any) => (
                <div key={c.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{c.category}</span>
                    <span className="font-mono text-cyan-300">{c.count}</span>
                  </div>
                  <ProgressBar value={(c.count / maxCat) * 100} colorClass="bg-blue-500" />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Locations with Highest Lost Reports</h3>
            <div className="space-y-3">
              {(data?.byLocation || []).map((l: any) => (
                <div key={l.location_name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{l.location_name}</span>
                    <span className="font-mono text-rose-300">{l.count}</span>
                  </div>
                  <ProgressBar value={(l.count / maxLoc) * 100} colorClass="bg-rose-500" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    student_id_code: user?.student_id_code || '',
    department: user?.department || '',
    phone: user?.phone || '',
  });
  const [saved, setSaved] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(form) });
    await refreshUser();
    setSaved('Profile updated successfully.');
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <User className="h-5 w-5 text-cyan-400" /> User Profile
        </h1>
        {saved && <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-300">{saved}</div>}
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Full Name</label>
              <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Student / Staff ID</label>
                <Input value={form.student_id_code} onChange={(e) => setForm({ ...form, student_id_code: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Department</label>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Phone (Private)</label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <Button type="submit">Save Profile</Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [pref, setPref] = useState(user?.contact_preference || 'both');
  const [emailEnabled, setEmailEnabled] = useState(Boolean(user?.notification_email_enabled ?? true));
  const [msg, setMsg] = useState('');

  const save = async () => {
    await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ contact_preference: pref, notification_email_enabled: emailEnabled }),
    });
    await refreshUser();
    setMsg('Notification preferences saved.');
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="h-5 w-5 text-cyan-400" /> Account &amp; Notification Settings
        </h1>
        {msg && <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-300">{msg}</div>}
        <Card className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-300">Preferred Contact Channel</label>
            <Select value={pref} onChange={(e) => setPref(e.target.value)}>
              <option value="in_app">In-App Notifications</option>
              <option value="email">Email Only</option>
              <option value="both">Both In-App &amp; Email</option>
            </Select>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
            <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} className="rounded" />
            Enable email alerts when SMTP is configured
          </label>
          <Button onClick={save}>Save Settings</Button>
        </Card>
      </div>
    </AppShell>
  );
}
