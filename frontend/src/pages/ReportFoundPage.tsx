import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Shield, Sparkles } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Button, Input, Textarea, Select } from '../components/ui/primitives';
import { apiFetch } from '../lib/api';
import { ITEM_CATEGORIES } from '../lib/utils';

export function ReportFoundPage() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState<any[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    item_name: '',
    category: 'Electronics',
    description: '',
    brand: '',
    colour: '',
    distinctive_features: '',
    confidential_details: '',
    date_found: new Date().toISOString().slice(0, 10),
    time_found: '12:00',
    location_name: 'Library',
    additional_info: '',
  });

  useEffect(() => {
    apiFetch<{ locations: any[] }>('/locations').then((r) => setLocations(r.locations)).catch(() => {});
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const next = [...files, ...selected].slice(0, 5);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const removeImage = (idx: number) => {
    const next = files.filter((_, i) => i !== idx);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('images', f));
      await apiFetch('/items/found', { method: 'POST', body: fd });
      navigate('/my-reports');
    } catch (err: any) {
      setError(err.message || 'Failed to submit found item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Report a Found Item</h1>
          <p className="text-sm text-slate-400">
            You do not need to know the owner or exact item name. AI will analyse your photo and match potential owners.
          </p>
        </div>

        <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3.5 flex items-center gap-3 text-xs text-cyan-200">
          <Shield className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>Sensitive items (Identity Cards &amp; Wallets) are automatically masked from public listings to protect personal data.</span>
        </div>

        {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-300">{error}</div>}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Item Name (Optional if unsure)</label>
                <Input value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} placeholder="e.g. Black Wireless Headphones" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Estimated Category *</label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Description *</label>
              <Textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Where was it found and what does it look like?" />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Brand (if identifiable)</label>
                <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. boAt" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Colour</label>
                <Input value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} placeholder="e.g. Black" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Distinctive Visual Features</label>
                <Input value={form.distinctive_features} onChange={(e) => setForm({ ...form, distinctive_features: e.target.value })} placeholder="e.g. Scratch on left earcup" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Date Found *</label>
                <Input type="date" required value={form.date_found} onChange={(e) => setForm({ ...form, date_found: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Approximate Time</label>
                <Input type="time" value={form.time_found} onChange={(e) => setForm({ ...form, time_found: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Location Found *</label>
                <Select value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })}>
                  {locations.length ? locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>) : <option value="Library">Library</option>}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-cyan-300">Confidential Verification Detail (Hidden from Public)</label>
              <Input value={form.confidential_details} onChange={(e) => setForm({ ...form, confidential_details: e.target.value })} placeholder="e.g. Card contents, hidden sticker, or cash amount for owner verification" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Handover / Additional Info</label>
              <Input value={form.additional_info} onChange={(e) => setForm({ ...form, additional_info: e.target.value })} placeholder="e.g. Handed in to Library Front Desk" />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Upload Photographs</label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-blue-500/60 bg-slate-900/50 py-6 cursor-pointer transition">
                <Upload className="h-6 w-6 text-cyan-400 mb-1.5" />
                <span className="text-xs text-slate-300">Select JPEG, PNG, or WebP images</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
              {previews.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-2">
                  {previews.map((src, idx) => (
                    <div key={idx} className="relative h-20 w-20 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeImage(idx)} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/75 text-white flex items-center justify-center">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Analysing & Matching...' : 'Submit Found Item & Trigger AI Investigation'}
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
