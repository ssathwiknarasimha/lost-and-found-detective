import crypto from 'crypto';
import { env } from '../config/env.js';

export interface GeneratedQuestion {
  id: string;
  question_text: string;
  expected_hint: string;
  order_index: number;
}

/**
 * AGENT 4: OWNERSHIP VERIFICATION AGENT
 * Generates non-public verification questions without exposing confidential details,
 * and evaluates claimant answers against confidential ground truth.
 */
export function generateVerificationQuestions(params: {
  category: string;
  itemName: string;
  foundConfidential?: string | null;
  lostConfidential?: string | null;
  distinctiveFeatures?: string | null;
}): GeneratedQuestion[] {
  const hint = params.foundConfidential || params.lostConfidential || params.distinctiveFeatures || '';
  const questions: GeneratedQuestion[] = [];

  // Category-tailored intelligent questions that never leak the answer
  if (params.category === 'Electronics') {
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: `What distinctive mark, sticker, serial detail, or accessory condition is present on your ${params.itemName}?`,
      expected_hint: hint || params.distinctiveFeatures || 'distinctive mark',
      order_index: 0,
    });
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'Is there any engraving, internal sticker, wallpaper, or Bluetooth device name associated with it?',
      expected_hint: hint,
      order_index: 1,
    });
  } else if (params.category === 'Identity Cards') {
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'What are the last 3 characters/digits of your Student ID number printed on the card?',
      expected_hint: hint,
      order_index: 0,
    });
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'What department or blood group is printed on the card?',
      expected_hint: hint,
      order_index: 1,
    });
  } else if (params.category === 'Wallets and Money') {
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'Name at least two non-cash cards, passes, or receipts inside the wallet.',
      expected_hint: hint,
      order_index: 0,
    });
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'Approximately how much cash (if any) was inside?',
      expected_hint: hint,
      order_index: 1,
    });
  } else {
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: `Describe a hidden or non-public detail inside or on your ${params.itemName} (e.g., contents, initials, or specific wear).`,
      expected_hint: hint || params.distinctiveFeatures || 'hidden detail',
      order_index: 0,
    });
    questions.push({
      id: `vq-${crypto.randomUUID().slice(0, 8)}`,
      question_text: 'Where exactly did you last place or use the item before noticing it was missing?',
      expected_hint: params.distinctiveFeatures || hint,
      order_index: 1,
    });
  }

  return questions;
}

function tokenOverlapScore(answer: string, reference: string): number {
  if (!reference.trim()) return 0.7; // Neutral baseline when no confidential note was recorded
  const aTokens = new Set(
    answer.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1)
  );
  const rTokens = reference
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

  if (rTokens.length === 0) return 0.65;
  let hits = 0;
  for (const t of rTokens) {
    if (aTokens.has(t) || [...aTokens].some((at) => at.includes(t) || t.includes(at))) {
      hits++;
    }
  }
  const ratio = hits / Math.min(rTokens.length, 4);
  return Math.max(0.15, Math.min(0.98, ratio * 0.85 + 0.12));
}

export async function evaluateVerificationAnswers(params: {
  questionsAndAnswers: Array<{
    question_id: string;
    question_text: string;
    expected_hint: string;
    answer_text: string;
  }>;
  confidentialTruth: string;
}): Promise<{
  overallConfidence: number;
  recommendation: 'APPROVE' | 'REJECT' | 'ADMIN_REVIEW';
  explanation: string;
  perQuestion: Array<{ question_id: string; score: number; notes: string }>;
}> {
  // Optional Gemini evaluation if configured
  if (env.geminiApiKey && params.confidentialTruth) {
    try {
      const prompt = `You are an Ownership Verification Agent. Compare the claimant's answers against the confidential item truth. Never reveal confidential details in your explanation. Return JSON: { "overallConfidence": 0-100, "recommendation": "APPROVE"|"REJECT"|"ADMIN_REVIEW", "explanation": "..." }.\nConfidential truth: ${params.confidentialTruth}\nQ&A: ${JSON.stringify(params.questionsAndAnswers.map((x) => ({ q: x.question_text, a: x.answer_text })))}`;
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          const conf = Number(parsed.overallConfidence || 70);
          return {
            overallConfidence: conf,
            recommendation: parsed.recommendation || (conf >= 80 ? 'APPROVE' : conf >= 50 ? 'ADMIN_REVIEW' : 'REJECT'),
            explanation: parsed.explanation || 'Evaluated by Gemini Ownership Verification Agent.',
            perQuestion: params.questionsAndAnswers.map((qa) => ({
              question_id: qa.question_id,
              score: Math.round(conf) / 100,
              notes: 'Evaluated via Gemini LLM verification',
            })),
          };
        }
      }
    } catch {
      // fall through to local evaluator
    }
  }

  const perQuestion = params.questionsAndAnswers.map((qa) => {
    const ref = `${qa.expected_hint || ''} ${params.confidentialTruth || ''}`.trim();
    const sim = tokenOverlapScore(qa.answer_text, ref);
    return {
      question_id: qa.question_id,
      score: Math.round(sim * 100) / 100,
      notes: `Semantic consistency: ${Math.round(sim * 100)}%`,
    };
  });

  const avg =
    perQuestion.reduce((acc, q) => acc + q.score, 0) / Math.max(1, perQuestion.length);
  const overallConfidence = Math.round(avg * 1000) / 10;

  let recommendation: 'APPROVE' | 'REJECT' | 'ADMIN_REVIEW' = 'ADMIN_REVIEW';
  let explanation = '';

  if (overallConfidence >= 78) {
    recommendation = 'APPROVE';
    explanation = `Claimant answers strongly align (${overallConfidence}% confidence) with confidential item characteristics. Recommended for approval.`;
  } else if (overallConfidence >= 48) {
    recommendation = 'ADMIN_REVIEW';
    explanation = `Partial consistency (${overallConfidence}% confidence). Escalated to Administrator/Coordinator for manual review per safety policy.`;
  } else {
    recommendation = 'REJECT';
    explanation = `Low consistency (${overallConfidence}% confidence) with confidential item details. Recommended for rejection or admin verification.`;
  }

  return { overallConfidence, recommendation, explanation, perQuestion };
}
