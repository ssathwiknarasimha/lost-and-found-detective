import { Router } from 'express';
import { getDb } from '../db/schema.js';
import { AuthRequest, optionalAuth, sanitizeItemForPublic } from '../middleware/auth.js';

const router = Router();

// GET /api/matches - returns matches (students see matches for their own lost items or public non-sensitive matches; admins/coordinators see all)
router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const { category = '', minScore = '0', sort = 'relevance' } = req.query as Record<string, string>;

  const rows = db.prepare(`
    SELECT m.*,
           l.item_name as lost_name, l.category as lost_category, l.location_name as lost_location, l.date_lost, l.user_id as lost_user_id, l.is_sensitive as lost_sensitive, l.status as lost_status,
           f.item_name as found_name, f.category as found_category, f.location_name as found_location, f.date_found, f.user_id as found_user_id, f.is_sensitive as found_sensitive, f.status as found_status,
           (SELECT image_url FROM item_images WHERE lost_item_id = l.id LIMIT 1) as lost_image,
           (SELECT image_url FROM item_images WHERE found_item_id = f.id LIMIT 1) as found_image,
           (SELECT id FROM claims WHERE match_id = m.id LIMIT 1) as claim_id
    FROM ai_matches m
    JOIN lost_items l ON m.lost_item_id = l.id
    JOIN found_items f ON m.found_item_id = f.id
    WHERE m.overall_score >= ?
    ORDER BY ${sort === 'newest' ? 'm.created_at DESC' : sort === 'oldest' ? 'm.created_at ASC' : 'm.overall_score DESC'}
  `).all(Number(minScore) || 0) as any[];

  const filtered = rows
    .filter((r) => !category || r.lost_category === category)
    .map((r) => ({
      ...r,
      matching_attributes: JSON.parse(r.matching_attributes || '[]'),
      conflicting_attributes: JSON.parse(r.conflicting_attributes || '[]'),
      lost_name:
        r.lost_sensitive && (!req.user || (req.user.role === 'student' && req.user.id !== r.lost_user_id))
          ? `[Protected] ${r.lost_category}`
          : r.lost_name,
      found_name:
        r.found_sensitive && (!req.user || (req.user.role === 'student' && req.user.id !== r.lost_user_id && req.user.id !== r.found_user_id))
          ? `[Protected] ${r.found_category}`
          : r.found_name,
    }));

  res.json({ matches: filtered });
});

// GET /api/matches/:id
router.get('/:id', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const match = db.prepare(`SELECT * FROM ai_matches WHERE id = ?`).get(String(req.params.id)) as any;
  if (!match) {
    res.status(404).json({ error: 'Match not found' });
    return;
  }

  const lostItem = db.prepare(`SELECT * FROM lost_items WHERE id = ?`).get(match.lost_item_id) as any;
  const foundItem = db.prepare(`SELECT * FROM found_items WHERE id = ?`).get(match.found_item_id) as any;
  const lostImages = db.prepare(`SELECT * FROM item_images WHERE lost_item_id = ?`).all(match.lost_item_id);
  const foundImages = db.prepare(`SELECT * FROM item_images WHERE found_item_id = ?`).all(match.found_item_id);
  const lostAnalysis = db.prepare(`SELECT * FROM image_analysis WHERE item_type = 'lost' AND item_id = ? LIMIT 1`).get(match.lost_item_id) as any;
  const foundAnalysis = db.prepare(`SELECT * FROM image_analysis WHERE item_type = 'found' AND item_id = ? LIMIT 1`).get(match.found_item_id) as any;
  const activities = db.prepare(`SELECT * FROM agent_activity WHERE match_id = ? ORDER BY created_at ASC`).all(match.id);
  const claim = db.prepare(`SELECT id, status, verification_confidence, ai_recommendation FROM claims WHERE match_id = ? LIMIT 1`).get(match.id);
  const history = db.prepare(`SELECT * FROM item_status_history WHERE entity_id IN (?, ?, ?) ORDER BY created_at ASC`).all(match.id, match.lost_item_id, match.found_item_id);

  res.json({
    match: {
      ...match,
      matching_attributes: JSON.parse(match.matching_attributes || '[]'),
      conflicting_attributes: JSON.parse(match.conflicting_attributes || '[]'),
    },
    lostItem: sanitizeItemForPublic(lostItem, req.user),
    foundItem: sanitizeItemForPublic(foundItem, req.user),
    lostImages,
    foundImages,
    lostAnalysis: lostAnalysis
      ? {
          ...lostAnalysis,
          detected_colours: JSON.parse(lostAnalysis.detected_colours || '[]'),
          visual_features: JSON.parse(lostAnalysis.visual_features || '[]'),
        }
      : null,
    foundAnalysis: foundAnalysis
      ? {
          ...foundAnalysis,
          detected_colours: JSON.parse(foundAnalysis.detected_colours || '[]'),
          visual_features: JSON.parse(foundAnalysis.visual_features || '[]'),
        }
      : null,
    activities,
    claim,
    history,
  });
});

export default router;
