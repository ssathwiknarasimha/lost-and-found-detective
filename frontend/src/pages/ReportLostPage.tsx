import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, AlertTriangle, Sparkles } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Button, Input, Textarea, Select } from '../components/ui/primitives';
import { apiFetch } from '../lib/api';
import { ITEM_CATEGORIES } from '../lib/utils';

export function ReportLostPage() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState<any[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    item_name: '',
    category: 'Electronics',
    description: '',
    brand: '',
    colour: '',
    model_or_features: '',
    date_lost: new Date().toISOString().slice(0, 10),
    time_lost: '11:00',
    location_name: 'Library',
    additional_details: '',
    confidential_details: '',
    contact_preference: 'in_app',
  });

  useEffect(() => {
    apiFetch<{ locations: any[] }>('/locations').then((r) => setLocations(r.locations)).catch(() => {});
  }, []);

  // Smart Duplicate Detection check
  useEffect(() => {
    if (form.item_name.trim().length < 3) {
      setDuplicates([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<{ duplicates: any[] }>('/items/check-duplicate', {
        method: 'POST',
        body: JSON.stringify({
          type: 'lost',
          item_name: form.item_name,
          category: form.category,
          location_name: form.location_name,
          date: form.date_lost,
        }),
      })
        .then((r) => setDuplicates(r.duplicates))
        .catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [form.item_name, form.category, form.location_name, form.date_lost]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const valid = selected.filter((f) => f.size <= 5 * 1024 * 1024);
    if (valid.length < selected.length) {
      setError('Some files exceeded the 5MB size limit and were skipped.');
    }
    const next = [...files, ...valid].slice(0, 5);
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

      const res = await apiFetch<{ id: string; investigation: any }>('/items/lost', {
        method: 'POST',
        body: fd,
      });
      if (res.investigation?.matchesCreated > 0) {
        navigate('/matches');
      } else {
        navigate('/my-reports');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to submit lost item report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Report a Lost Item</h1>
          <p className="text-sm text-slate-400">
            Submitting this report automatically activates our 5-agent AI investigation pipeline.
          </p>
        </div>

        {duplicates.length > 0 && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200 space-y-1">
              <div className="font-semibold">Smart Duplicate Detection Warning</div>
              <p>A similar active lost report already exists: {duplicates.map((d) => `"${d.item_name}" (${d.location_name})`).join(', ')}.</p>
            </div>
          </div>
        )}

        {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-300">{error}</div>}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Item Name *</label>
                <Input required value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} placeholder="e.g. Black boAt Wireless Headphones" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Category *</label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Detailed Description *</label>
              <Textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe appearance, scratches, stickers, case, or contents..." />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Brand</label>
                <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Apple, boAt, Casio" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Primary Colour</label>
                <Input value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} placeholder="e.g. Matte Black" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Model / Identifying Features</label>
                <Input value={form.model_or_features} onChange={(e) => setForm({ ...form, model_or_features: e.target.value })} placeholder="e.g. Scratch on left side" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Date Lost *</label>
                <Input type="date" required value={form.date_lost} onChange={(e) => setForm({ ...form, date_lost: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Approximate Time</label>
                <Input type="time" value={form.time_lost} onChange={(e) => setForm({ ...form, time_lost: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Location Lost *</label>
                <Select value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })}>
                  {locations.length ? locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>) : <option value="Library">Library</option>}
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Additional Details</label>
                <Input value={form.additional_details} onChange={(e) => setForm({ ...form, additional_details: e.target.value })} placeholder="Table/room number or context" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Contact Preference</label>
                <Select value={form.contact_preference} onChange={(e) => setForm({ ...form, contact_preference: e.target.value })}>
                  <option value="in_app">In-App Notifications Only</option>
                  <option value="email">Email Notifications</option>
                  <option value="both">Both In-App &amp; Email</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-cyan-300">Confidential Ownership Clue (Private — Never Public)</label>
              <Input value={form.confidential_details} onChange={(e) => setForm({ ...form, confidential_details: e.target.value })} placeholder="Hidden serial number, inner sticker, or contents used to verify ownership" />
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Upload Photographs (Max 5 images, 5MB each)</label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-blue-500/60 bg-slate-900/50 py-6 cursor-pointer transition">
                <Upload className="h-6 w-6 text-cyan-400 mb-1.5" />
                <span className="text-xs text-slate-300">Click to select JPEG, PNG, or WebP images</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>

              {previews.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-2">
                  {previews.map((src, idx) => (
                    <div key={idx} className="relative h-20 w-20 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/75 text-white flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Running 5-Agent AI Investigation...' : 'Submit Lost Report & Start AI Investigation'}
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
