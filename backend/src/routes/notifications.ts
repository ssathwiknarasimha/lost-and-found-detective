import { Router } from 'express';
import { getDb } from '../db/schema.js';
import { AuthRequest, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const notifications = db.prepare(`
    SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(req.user!.id);
  const unreadRow = db.prepare(`SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`).get(req.user!.id) as { count: number };
  res.json({ notifications, unreadCount: unreadRow.count });
});

router.patch('/:id/read', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(String(req.params.id), req.user!.id);
  res.json({ message: 'Marked as read' });
});

router.post('/read-all', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(req.user!.id);
  res.json({ message: 'All notifications marked as read' });
});

export default router;
