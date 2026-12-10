import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Radar, Search, ShieldCheck, Eye, FileText, MapPin, Bell,
  Sparkles, ArrowRight, CheckCircle2, Play, Cpu, Lock
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Button, Card, Badge, Select } from '../components/ui/primitives';
import { MatchScoreBreakdown } from '../components/MatchScoreBreakdown';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<any>(null);
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [selectedScenario, setSelectedScenario] = useState('scenario-strong-match');
  const [demoResult, setDemoResult] = useState<any>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    apiFetch('/analytics').then(setAnalytics).catch(() => {});
    apiFetch<{ scenarios: any[] }>('/demo/scenarios')
      .then((res) => setScenarios(res.scenarios))
      .catch(() => {});
  }, []);

  const runDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await apiFetch('/demo/run-investigation', {
        method: 'POST',
        body: JSON.stringify({ scenarioId: selectedScenario }),
      });
      setDemoResult(res);
    } finally {
      setDemoLoading(false);
    }
  };

  const stats = analytics?.summary || {
    totalLost: 10,
    totalFound: 10,
    recoveredCount: 2,
    potentialMatches: 5,
  };

  return (
    <div className="min-h-screen bg-[#060A17] text-slate-100">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060A17]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Radar className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">THE LOST &amp; FOUND DETECTIVE</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open Investigation Hub</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Student Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden cyber-grid border-b border-slate-800/80">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-600/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <Badge className="bg-blue-500/15 text-cyan-300 border-blue-400/30 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" /> Multi-Agent AI Campus Investigation Platform
              </Badge>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                Lost Something? <br />
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                  Let AI Find It.
                </span>
              </h1>
              <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
                Five specialised AI detectives collaborate in real time—analysing item photographs,
                semantic descriptions, campus proximity, and confidential ownership clues to reunite
                students with their belongings safely.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to={user ? '/report-lost' : '/login'}>
                  <Button size="lg" className="gap-2">
                    <Search className="h-4 w-4" /> Report a Lost Item
                  </Button>
                </Link>
                <Link to={user ? '/report-found' : '/login'}>
                  <Button size="lg" variant="secondary" className="gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Report a Found Item
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Animated AI Investigation Radar Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card className="p-6 space-y-4 border-cyan-500/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
                    5-Agent Investigation Pipeline
                  </span>
                  <span className="text-xs text-emerald-400 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" /> Active
                  </span>
                </div>
                <div className="space-y-2.5">
                  {[
                    { icon: Eye, name: '1. Image Detective', desc: 'Extracts object type, brand, colour & visual embeddings' },
                    { icon: FileText, name: '2. Description Detective', desc: 'Detects semantic overlap & conflicting attributes' },
                    { icon: MapPin, name: '3. Location & Time Investigator', desc: 'Evaluates campus zone proximity & timeline decay' },
                    { icon: ShieldCheck, name: '4. Ownership Verification Agent', desc: 'Generates non-public clue challenges' },
                    { icon: Bell, name: '5. Notification & Recovery Agent', desc: 'Alerts owners & coordinates safe handover' },
                  ].map((agent) => {
                    const Icon = agent.icon;
                    return (
                      <div key={agent.name} className="flex items-center gap-3 rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5">
                        <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">{agent.name}</div>
                          <div className="text-[11px] text-slate-400">{agent.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Lost Reports', value: stats.totalLost, color: 'text-rose-400' },
            { label: 'Total Found Reports', value: stats.totalFound, color: 'text-sky-400' },
            { label: 'Active AI Matches', value: stats.potentialMatches, color: 'text-cyan-300' },
            { label: 'Successful Recoveries', value: stats.recoveredCount, color: 'text-emerald-400' },
          ].map((s) => (
            <Card key={s.label} className="text-center py-5">
              <div className={`text-3xl font-extrabold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-slate-400 mt-1">{s.label}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* Hackathon Presentation Mode */}
      <section id="demo-mode" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="p-6 lg:p-8 border-cyan-500/30 bg-gradient-to-br from-[#0D1733] to-[#080E20] space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-400/30 mb-2">
                <Cpu className="h-3.5 w-3.5" /> Hackathon Presentation Mode
              </Badge>
              <h2 className="text-2xl font-bold text-white">Live Multi-Agent AI Investigation Demo</h2>
              <p className="text-sm text-slate-400 mt-1">
                Select a real campus test scenario and watch all 5 AI agents execute the matching &amp; verification pipeline live.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className="sm:w-80"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </Select>
              <Button onClick={runDemo} disabled={demoLoading} className="shrink-0">
                <Play className="h-4 w-4" />
                {demoLoading ? 'Investigating...' : 'Run AI Investigation Demo'}
              </Button>
            </div>
          </div>

          {demoResult && (
            <div className="space-y-6 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Badge className="bg-slate-800 text-slate-300 border-slate-700">
                  Execution Engine: {demoResult.aiMode === 'local-heuristic' ? 'Transparent Local/Demo AI Mode' : demoResult.aiMode}
                </Badge>
                <span className="text-xs font-semibold text-cyan-300">
                  Result Classification: {demoResult.scores.category}
                </span>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <div className="text-[10px] uppercase text-rose-400 font-semibold mb-1.5">Lost Report</div>
                      <img src={demoResult.lostItem.image_url} alt={demoResult.lostItem.item_name} className="w-full h-32 object-contain rounded-lg bg-slate-950 mb-2" />
                      <div className="text-xs font-semibold text-white">{demoResult.lostItem.item_name}</div>
                      <div className="text-[11px] text-slate-400">{demoResult.lostItem.location_name} • {demoResult.lostItem.date_lost}</div>
                    </div>
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <div className="text-[10px] uppercase text-emerald-400 font-semibold mb-1.5">Found Report</div>
                      <img src={demoResult.foundItem.image_url} alt={demoResult.foundItem.item_name} className="w-full h-32 object-contain rounded-lg bg-slate-950 mb-2" />
                      <div className="text-xs font-semibold text-white">{demoResult.foundItem.item_name}</div>
                      <div className="text-[11px] text-slate-400">{demoResult.foundItem.location_name} • {demoResult.foundItem.date_found}</div>
                    </div>
                  </div>

                  <MatchScoreBreakdown
                    overall={demoResult.scores.overall}
                    image={demoResult.scores.image}
                    description={demoResult.scores.description}
                    attributes={demoResult.scores.attributes}
                    location={demoResult.scores.location}
                    time={demoResult.scores.time}
                    matchingAttributes={demoResult.matchingAttributes}
                    conflictingAttributes={demoResult.conflictingAttributes}
                  />
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white">Agent Collaboration Timeline</h3>
                  {demoResult.timeline.map((step: any) => (
                    <div key={step.step} className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-cyan-300">
                          Step {step.step}: {step.agent}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400">{step.durationMs}ms</span>
                      </div>
                      <p className="text-xs text-slate-300">{step.summary}</p>
                      {step.questions && step.questions.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
                          <div className="text-[10px] uppercase text-amber-300 font-semibold flex items-center gap-1">
                            <Lock className="h-3 w-3" /> Generated Verification Prompts:
                          </div>
                          {step.questions.map((q: string, idx: number) => (
                            <p key={idx} className="text-[11px] text-slate-400">• {q}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* Recent Recoveries */}
      {analytics?.recentRecoveries?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-white">Recent Successfully Recovered Items</h2>
            <Link to="/login" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              Sign in to view your investigations <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.recentRecoveries.map((r: any) => (
              <Card key={r.id} className="flex items-center gap-4">
                <img src={r.image_url} alt={r.item_name} className="h-16 w-16 rounded-xl bg-slate-950 object-contain p-1 shrink-0" />
                <div>
                  <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 mb-1">RECOVERED</Badge>
                  <div className="text-sm font-semibold text-white">{r.item_name}</div>
                  <div className="text-xs text-slate-400">{r.location_name} • {r.date_lost}</div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 mt-12 text-center text-xs text-slate-500">
        <p>THE LOST &amp; FOUND DETECTIVE • Campus AI Investigation Platform</p>
        <p className="mt-1">Support Desk: Administrative Block Room 104 • support@campus-detective.edu</p>
      </footer>
    </div>
  );
}
