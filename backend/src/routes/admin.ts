import { Router } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/schema.js';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { dispatchNotification, recordStatusHistory } from '../agents/notificationRecoveryAgent.js';
import { getMatchingWeights } from '../agents/matchingEngine.js';

const router = Router();

router.use(requireAuth, requireRole('admin', 'coordinator'));

router.get('/users', (_req, res) => {
  const db = getDb();
  const users = db.prepare(`
    SELECT u.id, u.email, u.role, u.email_verified, u.is_active, u.created_at,
           p.full_name, p.student_id_code, p.department
    FROM users u LEFT JOIN profiles p ON u.id = p.id
    ORDER BY u.created_at DESC
  `).all();
  res.json({ users });
});

router.patch('/users/:id', (req: AuthRequest, res) => {
  const { role, is_active } = req.body || {};
  const db = getDb();
  const userId = String(req.params.id);
  db.prepare(`
    UPDATE users SET role = COALESCE(?, role), is_active = COALESCE(?, is_active), updated_at = datetime('now') WHERE id = ?
  `).run(role ?? null, typeof is_active === 'boolean' ? (is_active ? 1 : 0) : null, userId);

  db.prepare(`
    INSERT INTO admin_actions (id, admin_user_id, action_type, target_type, target_id, reason)
    VALUES (?, ?, 'USER_UPDATE', 'user', ?, ?)
  `).run(`adm-${crypto.randomUUID().slice(0, 8)}`, req.user!.id, userId, `Updated role/status`);

  res.json({ message: 'User updated.' });
});

// Override AI recommendation / Approve or Reject claim with mandatory recorded reason
router.post('/claims/:id/decision', async (req: AuthRequest, res) => {
  const { decision, reason, recovery_instructions } = req.body || {};
  if (!['CLAIM APPROVED', 'CLAIM REJECTED'].includes(decision) || !reason) {
    res.status(400).json({ error: 'Valid decision (CLAIM APPROVED / CLAIM REJECTED) and recorded reason are required.' });
    return;
  }

  const db = getDb();
  const claim = db.prepare(`SELECT * FROM claims WHERE id = ?`).get(String(req.params.id)) as any;
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }

  const instructions =
    decision === 'CLAIM APPROVED'
      ? recovery_instructions || 'Present your Student ID at the Administrative Block Lost & Found Desk (9 AM – 5 PM) to complete handover.'
      : null;

  db.prepare(`
    UPDATE claims
    SET status = ?, admin_decision_by = ?, admin_override_reason = ?, recovery_instructions = COALESCE(?, recovery_instructions), updated_at = datetime('now')
    WHERE id = ?
  `).run(decision, req.user!.id, reason, instructions, claim.id);

  const itemStatus = decision === 'CLAIM APPROVED' ? 'CLAIM APPROVED' : 'CLAIM REJECTED';
  db.prepare(`UPDATE lost_items SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(itemStatus, claim.lost_item_id);
  db.prepare(`UPDATE found_items SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(itemStatus, claim.found_item_id);
  db.prepare(`UPDATE ai_matches SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(itemStatus, claim.match_id);

  db.prepare(`
    INSERT INTO admin_actions (id, admin_user_id, action_type, target_type, target_id, reason, metadata)
    VALUES (?, ?, ?, 'claim', ?, ?, ?)
  `).run(`adm-${crypto.randomUUID().slice(0, 8)}`, req.user!.id, decision, claim.id, reason, JSON.stringify({ ai_recommendation: claim.ai_recommendation }));

  recordStatusHistory({
    entityType: 'claim',
    entityId: claim.id,
    previousStatus: claim.status,
    newStatus: decision,
    changedBy: req.user!.id,
    notes: `Administrator decision: ${reason}`,
  });

  await dispatchNotification({
    userId: claim.claimant_user_id,
    title: decision === 'CLAIM APPROVED' ? 'Claim Approved by Administrator' : 'Claim Decision Update',
    message:
      decision === 'CLAIM APPROVED'
        ? `Your claim has been approved. ${instructions}`
        : `Your claim was not approved. Reason: ${reason}`,
    type: decision === 'CLAIM APPROVED' ? 'claim_approved' : 'claim_rejected',
    linkUrl: `/verify/${claim.id}`,
  });

  res.json({ message: `Claim marked as ${decision}.` });
});

// Flag suspicious submission
router.post('/items/:type/:id/flag', (req: AuthRequest, res) => {
  const type = String(req.params.type);
  const id = String(req.params.id);
  const { flagged = true, reason = 'Flagged for manual review' } = req.body || {};
  const table = type === 'lost' ? 'lost_items' : 'found_items';
  const db = getDb();
  db.prepare(`UPDATE ${table} SET is_flagged = ?, updated_at = datetime('now') WHERE id = ?`).run(flagged ? 1 : 0, id);
  db.prepare(`
    INSERT INTO admin_actions (id, admin_user_id, action_type, target_type, target_id, reason)
    VALUES (?, ?, 'FLAG_SUBMISSION', ?, ?, ?)
  `).run(`adm-${crypto.randomUUID().slice(0, 8)}`, req.user!.id, type, id, reason);
  res.json({ message: flagged ? 'Submission flagged.' : 'Flag removed.' });
});

// Configurable matching weights
router.get('/weights', (_req, res) => {
  res.json({ weights: getMatchingWeights() });
});

router.put('/weights', (req: AuthRequest, res) => {
  const { image, description, attributes, location, time } = req.body || {};
  const total = Number(image) + Number(description) + Number(attributes) + Number(location) + Number(time);
  if (Math.abs(total - 100) > 0.1) {
    res.status(400).json({ error: 'Matching weights must sum to 100%.' });
    return;
  }
  const db = getDb();
  db.prepare(`INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES ('matching_weights', ?, datetime('now'))`).run(
    JSON.stringify({ image: Number(image), description: Number(description), attributes: Number(attributes), location: Number(location), time: Number(time) })
  );
  res.json({ message: 'Matching weights updated.' });
});

router.get('/audit-logs', (_req, res) => {
  const db = getDb();
  const actions = db.prepare(`
    SELECT a.*, p.full_name as admin_name
    FROM admin_actions a LEFT JOIN profiles p ON a.admin_user_id = p.id
    ORDER BY a.created_at DESC LIMIT 50
  `).all();
  res.json({ actions });
});

export default router;
