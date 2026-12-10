import { Router } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/schema.js';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { evaluateVerificationAnswers, generateVerificationQuestions } from '../agents/ownershipVerificationAgent.js';
import { dispatchNotification, recordStatusHistory } from '../agents/notificationRecoveryAgent.js';

const router = Router();

// GET /api/claims - user's own claims or all claims for admin/coordinator
router.get('/', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const isPrivileged = req.user!.role === 'admin' || req.user!.role === 'coordinator';
  const rows = db.prepare(`
    SELECT c.*,
           l.item_name as lost_item_name, l.category, l.location_name as lost_location,
           f.item_name as found_item_name, f.location_name as found_location,
           p.full_name as claimant_name,
           m.overall_score
    FROM claims c
    JOIN lost_items l ON c.lost_item_id = l.id
    JOIN found_items f ON c.found_item_id = f.id
    JOIN ai_matches m ON c.match_id = m.id
    LEFT JOIN profiles p ON c.claimant_user_id = p.id
    ${isPrivileged ? '' : 'WHERE c.claimant_user_id = ?'}
    ORDER BY c.created_at DESC
  `).all(...(isPrivileged ? [] : [req.user!.id]));

  res.json({ claims: rows });
});

// POST /api/claims/initiate - start ownership verification for a match
router.post('/initiate', requireAuth, async (req: AuthRequest, res) => {
  const { match_id } = req.body || {};
  if (!match_id) {
    res.status(400).json({ error: 'match_id is required.' });
    return;
  }

  const db = getDb();
  const match = db.prepare(`SELECT * FROM ai_matches WHERE id = ?`).get(match_id) as any;
  if (!match) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }

  const existing = db.prepare(`SELECT * FROM claims WHERE match_id = ?`).get(match_id) as any;
  if (existing) {
    res.json({ claim: existing, message: 'Existing verification claim loaded.' });
    return;
  }

  const lost = db.prepare(`SELECT * FROM lost_items WHERE id = ?`).get(match.lost_item_id) as any;
  const found = db.prepare(`SELECT * FROM found_items WHERE id = ?`).get(match.found_item_id) as any;

  const claimId = `claim-${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO claims (id, match_id, lost_item_id, found_item_id, claimant_user_id, status)
    VALUES (?, ?, ?, ?, ?, 'CLAIM PENDING')
  `).run(claimId, match_id, lost.id, found.id, req.user!.id);

  const questions = generateVerificationQuestions({
    category: lost.category,
    itemName: lost.item_name,
    foundConfidential: found.confidential_details,
    lostConfidential: lost.confidential_details,
    distinctiveFeatures: found.distinctive_features || lost.model_or_features,
  });

  const insertQ = db.prepare(`
    INSERT INTO verification_questions (id, claim_id, question_text, expected_hint, order_index)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const q of questions) {
    insertQ.run(q.id, claimId, q.question_text, q.expected_hint, q.order_index);
  }

  db.prepare(`UPDATE lost_items SET status = 'CLAIM PENDING', updated_at = datetime('now') WHERE id = ?`).run(lost.id);
  db.prepare(`UPDATE found_items SET status = 'CLAIM PENDING', updated_at = datetime('now') WHERE id = ?`).run(found.id);
  db.prepare(`UPDATE ai_matches SET status = 'CLAIM PENDING', updated_at = datetime('now') WHERE id = ?`).run(match_id);

  recordStatusHistory({
    entityType: 'claim',
    entityId: claimId,
    previousStatus: null,
    newStatus: 'CLAIM PENDING',
    changedBy: req.user!.id,
    notes: 'Ownership verification initiated by claimant',
  });

  await dispatchNotification({
    userId: req.user!.id,
    title: 'Verification Questions Ready',
    message: `Answer ${questions.length} ownership questions to verify your claim for "${lost.item_name}".`,
    type: 'verification_request',
    linkUrl: `/verify/${claimId}`,
  });

  res.status(201).json({ claimId, message: 'Claim initiated and verification questions generated.' });
});

// GET /api/claims/:id - get claim, questions (NEVER expose expected_hint to students!), and submitted answers
router.get('/:id', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const claim = db.prepare(`
    SELECT c.*, l.item_name as lost_item_name, l.category, l.location_name as lost_location, l.date_lost,
           f.item_name as found_item_name, f.location_name as found_location, f.date_found,
           m.overall_score, p.full_name as claimant_name
    FROM claims c
    JOIN lost_items l ON c.lost_item_id = l.id
    JOIN found_items f ON c.found_item_id = f.id
    JOIN ai_matches m ON c.match_id = m.id
    LEFT JOIN profiles p ON c.claimant_user_id = p.id
    WHERE c.id = ?
  `).get(String(req.params.id)) as any;

  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }

  const isPrivileged = req.user!.role === 'admin' || req.user!.role === 'coordinator';
  if (!isPrivileged && claim.claimant_user_id !== req.user!.id) {
    res.status(403).json({ error: 'You are not authorised to view this verification case.' });
    return;
  }

  const questions = db.prepare(`SELECT id, claim_id, question_text, question_type, order_index ${isPrivileged ? ', expected_hint' : ''} FROM verification_questions WHERE claim_id = ? ORDER BY order_index ASC`).all(claim.id);
  const answers = db.prepare(`SELECT * FROM verification_answers WHERE claim_id = ?`).all(claim.id);

  res.json({ claim, questions, answers });
});

// POST /api/claims/:id/submit - submit answers & run Ownership Verification Agent
router.post('/:id/submit', requireAuth, async (req: AuthRequest, res) => {
  const { answers } = req.body || {};
  if (!Array.isArray(answers) || answers.length === 0) {
    res.status(400).json({ error: 'Answers array is required.' });
    return;
  }

  const db = getDb();
  const claim = db.prepare(`SELECT * FROM claims WHERE id = ?`).get(String(req.params.id)) as any;
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  if (claim.claimant_user_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the claimant can submit verification answers.' });
    return;
  }

  const questions = db.prepare(`SELECT * FROM verification_questions WHERE claim_id = ? ORDER BY order_index ASC`).all(claim.id) as any[];
  const found = db.prepare(`SELECT confidential_details, distinctive_features FROM found_items WHERE id = ?`).get(claim.found_item_id) as any;
  const lost = db.prepare(`SELECT confidential_details, item_name, user_id FROM lost_items WHERE id = ?`).get(claim.lost_item_id) as any;

  const qaList = questions.map((q) => {
    const foundAns = answers.find((a: any) => a.question_id === q.id);
    return {
      question_id: q.id,
      question_text: q.question_text,
      expected_hint: q.expected_hint || '',
      answer_text: String(foundAns?.answer_text || '').trim(),
    };
  });

  const evaluation = await evaluateVerificationAnswers({
    questionsAndAnswers: qaList,
    confidentialTruth: `${found?.confidential_details || ''} ${lost?.confidential_details || ''} ${found?.distinctive_features || ''}`.trim(),
  });

  db.prepare(`DELETE FROM verification_answers WHERE claim_id = ?`).run(claim.id);
  const insertAns = db.prepare(`
    INSERT INTO verification_answers (id, claim_id, question_id, user_id, answer_text, similarity_score, evaluation_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const qa of qaList) {
    const evalItem = evaluation.perQuestion.find((p) => p.question_id === qa.question_id);
    insertAns.run(
      `va-${crypto.randomUUID().slice(0, 10)}`,
      claim.id,
      qa.question_id,
      req.user!.id,
      qa.answer_text,
      evalItem?.score || 0.5,
      evalItem?.notes || ''
    );
  }

  // Never auto-recover; high confidence goes to ADMIN REVIEW or CLAIM APPROVED (coordinator handover required)
  const newStatus =
    evaluation.recommendation === 'APPROVE'
      ? 'CLAIM APPROVED'
      : 'ADMIN REVIEW';

  const recoveryInstructions =
    newStatus === 'CLAIM APPROVED'
      ? 'Present your Student ID at the Administrative Block Lost & Found Desk (9:00 AM - 5:00 PM) to complete handover.'
      : null;

  db.prepare(`
    UPDATE claims
    SET status = ?, verification_confidence = ?, ai_recommendation = ?, ai_explanation = ?, recovery_instructions = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(newStatus, evaluation.overallConfidence, evaluation.recommendation, evaluation.explanation, recoveryInstructions, claim.id);

  db.prepare(`UPDATE lost_items SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(newStatus, claim.lost_item_id);
  db.prepare(`UPDATE found_items SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(newStatus, claim.found_item_id);
  db.prepare(`UPDATE ai_matches SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(newStatus, claim.match_id);

  recordStatusHistory({
    entityType: 'claim',
    entityId: claim.id,
    previousStatus: claim.status,
    newStatus,
    changedBy: req.user!.id,
    notes: `Verification evaluated (${evaluation.overallConfidence}% confidence -> ${evaluation.recommendation})`,
  });

  await dispatchNotification({
    userId: claim.claimant_user_id,
    title: newStatus === 'CLAIM APPROVED' ? 'Ownership Verified — Ready for Recovery' : 'Verification Under Admin Review',
    message:
      newStatus === 'CLAIM APPROVED'
        ? `Your ownership claim for "${lost.item_name}" was verified (${evaluation.overallConfidence}%). Check recovery instructions.`
        : `Your verification for "${lost.item_name}" (${evaluation.overallConfidence}%) has been routed to an administrator for final review.`,
    type: newStatus === 'CLAIM APPROVED' ? 'claim_approved' : 'verification_completed',
    linkUrl: `/verify/${claim.id}`,
  });

  if (newStatus === 'ADMIN REVIEW') {
    const admins = db.prepare(`SELECT id FROM users WHERE role IN ('admin', 'coordinator')`).all() as Array<{ id: string }>;
    for (const adm of admins) {
      await dispatchNotification({
        userId: adm.id,
        title: `Admin Review Needed: ${lost.item_name}`,
        message: `Claim ${claim.id} scored ${evaluation.overallConfidence}% and requires manual administrator review.`,
        type: 'admin_review',
        linkUrl: '/admin/claims',
      });
    }
  }

  res.json({
    status: newStatus,
    evaluation,
    recovery_instructions: recoveryInstructions,
  });
});

// POST /api/claims/:id/handover - coordinator/admin marks item RECOVERED after safe handover
router.post('/:id/handover', requireAuth, requireRole('admin', 'coordinator'), async (req: AuthRequest, res) => {
  const db = getDb();
  const claim = db.prepare(`SELECT * FROM claims WHERE id = ?`).get(String(req.params.id)) as any;
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }

  db.prepare(`
    UPDATE claims SET status = 'RECOVERED', handover_recorded_by = ?, handover_at = datetime('now'), updated_at = datetime('now')
    WHERE id = ?
  `).run(req.user!.id, claim.id);
  db.prepare(`UPDATE lost_items SET status = 'RECOVERED', updated_at = datetime('now') WHERE id = ?`).run(claim.lost_item_id);
  db.prepare(`UPDATE found_items SET status = 'RECOVERED', updated_at = datetime('now') WHERE id = ?`).run(claim.found_item_id);
  db.prepare(`UPDATE ai_matches SET status = 'RECOVERED', updated_at = datetime('now') WHERE id = ?`).run(claim.match_id);

  recordStatusHistory({
    entityType: 'claim',
    entityId: claim.id,
    previousStatus: claim.status,
    newStatus: 'RECOVERED',
    changedBy: req.user!.id,
    notes: 'Physical handover recorded by coordinator/administrator',
  });

  await dispatchNotification({
    userId: claim.claimant_user_id,
    title: 'Item Marked as Recovered',
    message: 'Your item handover has been officially recorded. Thank you for using The Lost & Found Detective!',
    type: 'recovery_confirmation',
    linkUrl: `/verify/${claim.id}`,
  });

  res.json({ message: 'Handover recorded and item status updated to RECOVERED.' });
});

export default router;
