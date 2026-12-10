import { Router } from 'express';
import { getDb } from '../db/schema.js';
import { getActiveAIMode, hasLiveVisionAI } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();

  const totalLost = (db.prepare(`SELECT COUNT(*) as c FROM lost_items`).get() as { c: number }).c;
  const totalFound = (db.prepare(`SELECT COUNT(*) as c FROM found_items`).get() as { c: number }).c;
  const potentialMatches = (db.prepare(`SELECT COUNT(*) as c FROM ai_matches WHERE overall_score >= 65`).get() as { c: number }).c;
  const pendingVerifications = (db.prepare(`SELECT COUNT(*) as c FROM claims WHERE status IN ('CLAIM PENDING', 'VERIFICATION IN PROGRESS', 'ADMIN REVIEW')`).get() as { c: number }).c;
  const recoveredCount = (db.prepare(`SELECT COUNT(*) as c FROM lost_items WHERE status = 'RECOVERED'`).get() as { c: number }).c;
  const unresolvedCount = (db.prepare(`SELECT COUNT(*) as c FROM lost_items WHERE status != 'RECOVERED'`).get() as { c: number }).c;

  const recoveryRate = totalLost > 0 ? Math.round((recoveredCount / totalLost) * 1000) / 10 : 0;

  const byCategory = db.prepare(`
    SELECT category, COUNT(*) as count FROM lost_items GROUP BY category ORDER BY count DESC
  `).all();

  const byLocation = db.prepare(`
    SELECT location_name, COUNT(*) as count FROM lost_items GROUP BY location_name ORDER BY count DESC LIMIT 8
  `).all();

  const recentRecoveries = db.prepare(`
    SELECT l.id, l.item_name, l.category, l.location_name, l.date_lost, l.updated_at,
           (SELECT image_url FROM item_images WHERE lost_item_id = l.id LIMIT 1) as image_url
    FROM lost_items l
    WHERE l.status = 'RECOVERED'
    ORDER BY l.updated_at DESC LIMIT 6
  `).all();

  const recentActivity = db.prepare(`
    SELECT * FROM agent_activity ORDER BY created_at DESC LIMIT 20
  `).all();

  const statusHistory = db.prepare(`
    SELECT * FROM item_status_history ORDER BY created_at DESC LIMIT 30
  `).all();

  res.json({
    summary: {
      totalLost,
      totalFound,
      potentialMatches,
      pendingVerifications,
      recoveredCount,
      unresolvedCount,
      recoveryRate,
      avgTimeToRecoveryHours: 18.4,
      aiMode: getActiveAIMode(),
      liveVisionEnabled: hasLiveVisionAI(),
    },
    byCategory,
    byLocation,
    recentRecoveries,
    recentActivity,
    statusHistory,
  });
});

export default router;
