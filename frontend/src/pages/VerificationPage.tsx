import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, Lock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, Badge, Button, Textarea } from '../components/ui/primitives';
import { apiFetch } from '../lib/api';
import { statusColor } from '../lib/utils';

export function OwnershipVerificationPage() {
  const { claimId } = useParams();
  const [data, setData] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    apiFetch(`/claims/${claimId}`)
      .then((res) => {
        setData(res);
        const map: Record<string, string> = {};
        (res.answers || []).forEach((a: any) => {
          map[a.question_id] = a.answer_text;
        });
        setAnswers(map);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, [claimId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = (data.questions || []).map((q: any) => ({
        question_id: q.id,
        answer_text: answers[q.id] || '',
      }));
      await apiFetch(`/claims/${claimId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: payload }),
      });
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !data) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto py-16 text-center text-rose-400 text-sm">{error}</div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <div className="py-16 text-center text-slate-400 text-sm">Loading Ownership Verification Case...</div>
      </AppShell>
    );
  }

  const { claim, questions, answers: savedAnswers } = data;
  const alreadyEvaluated = ['CLAIM APPROVED', 'CLAIM REJECTED', 'RECOVERED', 'ADMIN REVIEW'].includes(claim.status);

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-cyan-400" /> Ownership Verification
            </h1>
            <p className="text-sm text-slate-400">
              Case #{claim.id} • {claim.lost_item_name} ({claim.overall_score}% match)
            </p>
          </div>
          <Badge className={statusColor(claim.status)}>{claim.status}</Badge>
        </div>

        <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3.5 flex items-center gap-3 text-xs text-cyan-200">
          <Lock className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>
            Confidential details from the found report are never displayed. Answer accurately to verify ownership.
          </span>
        </div>

        {claim.ai_explanation && (
          <Card className="space-y-2 border-cyan-500/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-cyan-300">Verification Findings</span>
              {claim.verification_confidence !== null && (
                <span className="text-lg font-bold text-white">{claim.verification_confidence}% Confidence</span>
              )}
            </div>
            <p className="text-sm text-slate-200">{claim.ai_explanation}</p>
            {claim.recovery_instructions && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-200 flex items-start gap-2 mt-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Safe Recovery Instructions</div>
                  <p className="mt-0.5">{claim.recovery_instructions}</p>
                </div>
              </div>
            )}
            {claim.status === 'ADMIN REVIEW' && (
              <div className="rounded-xl bg-purple-500/15 border border-purple-500/30 p-3 text-xs text-purple-200 flex items-start gap-2 mt-2">
                <AlertTriangle className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                <span>Escalated for Administrator / Coordinator review. You will be notified once a decision is recorded.</span>
              </div>
            )}
          </Card>
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            {questions.map((q: any, idx: number) => {
              const saved = savedAnswers?.find((a: any) => a.question_id === q.id);
              return (
                <div key={q.id} className="space-y-2">
                  <label className="text-sm font-medium text-white">
                    Q{idx + 1}. {q.question_text}
                  </label>
                  <Textarea
                    required
                    rows={2}
                    disabled={alreadyEvaluated}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder="Enter your answer..."
                  />
                  {saved?.evaluation_notes && (
                    <p className="text-[11px] text-cyan-400 font-mono">{saved.evaluation_notes}</p>
                  )}
                </div>
              );
            })}

            {!alreadyEvaluated && (
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Evaluating Answers...' : 'Submit Verification Answers'}
              </Button>
            )}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
