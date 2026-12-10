import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Shield } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Input, Select, Badge, Button } from '../components/ui/primitives';
import { apiFetch } from '../lib/api';
import { ITEM_CATEGORIES, statusColor } from '../lib/utils';

export function MyReportsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [type, setType] = useState<'all' | 'lost' | 'found'>('all');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [mineOnly, setMineOnly] = useState(true);

  const load = () => {
    const params = new URLSearchParams({ type, q, category, status, sort, mine: String(mineOnly) });
    apiFetch<{ lost: any[]; found: any[] }>(`/items?${params.toString()}`)
      .then((res) => setItems([...res.lost, ...res.found]))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [type, category, status, sort, mineOnly]);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Reports &amp; Search Explorer</h1>
            <p className="text-sm text-slate-400">Filter by category, colour, location, status, or view your personal reports</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={mineOnly ? 'primary' : 'outline'} onClick={() => setMineOnly(true)}>My Reports</Button>
            <Button size="sm" variant={!mineOnly ? 'primary' : 'outline'} onClick={() => setMineOnly(false)}>All Campus Items</Button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <Card className="p-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2 flex gap-2">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, brand, description..." />
              <Button onClick={load}><Search className="h-4 w-4" /></Button>
            </div>
            <Select value={type} onChange={(e) => setType(e.target.value as any)}>
              <option value="all">Lost &amp; Found</option>
              <option value="lost">Lost Only</option>
              <option value="found">Found Only</option>
            </Select>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {['', 'LOST', 'FOUND', 'MATCH IDENTIFIED', 'CLAIM PENDING', 'RECOVERED'].map((st) => (
              <button
                key={st || 'ALL'}
                onClick={() => setStatus(st)}
                className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                  status === st ? 'bg-blue-600/25 border-blue-400 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {st || 'All Statuses'}
              </button>
            ))}
          </div>
        </Card>

        {/* Items Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge className={item.item_type === 'lost' ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' : 'bg-sky-500/15 text-sky-300 border-sky-500/30'}>
                    {item.item_type.toUpperCase()}
                  </Badge>
                  <Badge className={statusColor(item.status)}>{item.status}</Badge>
                </div>

                <div className="h-36 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-center overflow-hidden">
                  <img
                    src={item.images?.[0]?.image_url || '/uploads/samples/lost-headphones.svg'}
                    alt={item.item_name}
                    className="h-full w-full object-contain p-2"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-white truncate">{item.item_name}</h3>
                    {item.is_sensitive ? <Shield className="h-3.5 w-3.5 text-amber-400 shrink-0" /> : null}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{item.category} • {item.location_name} • {item.item_date}</p>
                  <p className="text-xs text-slate-300 mt-2 line-clamp-2">{item.description}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex justify-between items-center text-xs">
                <span className="text-slate-500">{item.colour || 'Unspecified'} {item.brand ? `• ${item.brand}` : ''}</span>
                <Link to="/matches" className="text-cyan-400 hover:underline font-medium">Check Matches →</Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
