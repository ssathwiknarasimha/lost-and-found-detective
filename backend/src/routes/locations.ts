import { Router } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/schema.js';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();
  const locations = db.prepare(`SELECT * FROM campus_locations ORDER BY name ASC`).all() as any[];
  const lostCounts = db.prepare(`SELECT location_name, COUNT(*) as count FROM lost_items GROUP BY location_name`).all() as Array<{ location_name: string; count: number }>;
  const foundCounts = db.prepare(`SELECT location_name, COUNT(*) as count FROM found_items GROUP BY location_name`).all() as Array<{ location_name: string; count: number }>;

  const lostMap = new Map(lostCounts.map((r) => [r.location_name, r.count]));
  const foundMap = new Map(foundCounts.map((r) => [r.location_name, r.count]));

  res.json({
    locations: locations.map((l) => ({
      ...l,
      nearby_locations: JSON.parse(l.nearby_locations || '[]'),
      lost_count: lostMap.get(l.name) || 0,
      found_count: foundMap.get(l.name) || 0,
    })),
  });
});

router.post('/', requireAuth, requireRole('admin', 'coordinator'), (req: AuthRequest, res) => {
  const { name, building_code, zone, latitude, longitude, map_x = 50, map_y = 50, nearby_locations = [], description = '' } = req.body || {};
  if (!name || !building_code || !zone) {
    res.status(400).json({ error: 'Name, building code, and zone are required.' });
    return;
  }
  const db = getDb();
  const id = `loc-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO campus_locations (id, name, building_code, zone, latitude, longitude, map_x, map_y, nearby_locations, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, building_code, zone, latitude || null, longitude || null, map_x, map_y, JSON.stringify(nearby_locations), description);
  res.status(201).json({ id, message: 'Campus location added.' });
});

router.put('/:id', requireAuth, requireRole('admin', 'coordinator'), (req: AuthRequest, res) => {
  const { name, building_code, zone, map_x, map_y, description, is_active } = req.body || {};
  const db = getDb();
  db.prepare(`
    UPDATE campus_locations
    SET name = COALESCE(?, name),
        building_code = COALESCE(?, building_code),
        zone = COALESCE(?, zone),
        map_x = COALESCE(?, map_x),
        map_y = COALESCE(?, map_y),
        description = COALESCE(?, description),
        is_active = COALESCE(?, is_active),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(name ?? null, building_code ?? null, zone ?? null, map_x ?? null, map_y ?? null, description ?? null, is_active ?? null, String(req.params.id));
  res.json({ message: 'Campus location updated.' });
});

export default router;
