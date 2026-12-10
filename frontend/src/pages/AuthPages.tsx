import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radar, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Button, Card, Input } from '../components/ui/primitives';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'admin' || user.role === 'coordinator' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Detective@2026');
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, 'Detective@2026');
      navigate(user.role === 'admin' || user.role === 'coordinator' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!email) {
      setError('Enter your email above first to request a password reset.');
      return;
    }
    const res = await apiFetch<{ message: string; demoNote?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setInfo(`${res.message} (${res.demoNote || ''})`);
  };

  return (
    <div className="min-h-screen bg-[#060A17] cyber-grid flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 items-center justify-center shadow-lg shadow-blue-500/30">
            <Radar className="h-6 w-6 text-white" />
          </Link>
          <h1 className="text-xl font-bold text-white">Sign In to Detective Hub</h1>
          <p className="text-xs text-slate-400">Access your lost/found reports, AI matches, and claims</p>
        </div>

        {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">{error}</div>}
        {info && <div className="rounded-xl bg-blue-500/15 border border-blue-500/30 px-3 py-2 text-xs text-cyan-300">{info}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Campus Email</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="aarav.sharma@campus.edu" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <label className="text-xs font-medium text-slate-300">Password</label>
              <button type="button" onClick={handleForgot} className="text-xs text-cyan-400 hover:underline">
                Forgot password?
              </button>
            </div>
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            <KeyRound className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="border-t border-slate-800 pt-4 space-y-2.5">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold text-center">
            One-Click Hackathon Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="secondary" size="sm" onClick={() => quickLogin('aarav.sharma@campus.edu')}>
              Student
            </Button>
            <Button variant="secondary" size="sm" onClick={() => quickLogin('coordinator@campus.edu')}>
              Coordinator
            </Button>
            <Button variant="secondary" size="sm" onClick={() => quickLogin('admin@campus.edu')}>
              Admin
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          New student?{' '}
          <Link to="/register" className="text-cyan-400 hover:underline font-medium">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    student_id_code: '',
    department: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060A17] cyber-grid flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex h-10 w-10 rounded-xl bg-blue-600/20 border border-blue-400/30 items-center justify-center text-cyan-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-white">Student Registration</h1>
          <p className="text-xs text-slate-400">Join The Lost &amp; Found Detective campus network</p>
        </div>

        {error && <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <Input type="email" required placeholder="College Email (.edu)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Student ID (e.g. CS2024-042)" value={form.student_id_code} onChange={(e) => setForm({ ...form, student_id_code: e.target.value })} />
            <Input placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <Input placeholder="Phone (Private - never shown publicly)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input type="password" required minLength={6} placeholder="Password (min 6 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Student Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-cyan-400 hover:underline font-medium">Sign in</Link>
        </p>
      </Card>
    </div>
  );
}
