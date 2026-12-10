import { Router } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/schema.js';
import { AuthRequest, optionalAuth, requireAuth, sanitizeItemForPublic } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { detectPotentialDuplicates, runMatchingPipelineForItem } from '../agents/matchingEngine.js';
import { recordStatusHistory } from '../agents/notificationRecoveryAgent.js';

const router = Router();

const SENSITIVE_CATEGORIES = new Set(['Identity Cards', 'Wallets and Money']);

function attachImages(db: any, items: any[], type: 'lost' | 'found') {
  const col = type === 'lost' ? 'lost_item_id' : 'found_item_id';
  const stmt = db.prepare(`SELECT id, image_url, is_primary FROM item_images WHERE ${col} = ? ORDER BY is_primary DESC`);
  return items.map((item) => ({
    ...item,
    images: stmt.all(item.id),
  }));
}

// GET /api/items?type=lost|found|all&q=&category=&colour=&brand=&location=&status=&sort=newest|oldest
router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const { type = 'all', q = '', category = '', colour = '', brand = '', location = '', status = '', sort = 'newest', mine = '' } = req.query as Record<string, string>;

  const queryItems = (itemType: 'lost' | 'found') => {
    const table = itemType === 'lost' ? 'lost_items' : 'found_items';
    const dateCol = itemType === 'lost' ? 'date_lost' : 'date_found';
    const clauses: string[] = ['1=1'];
    const params: any[] = [];

    if (mine === 'true' && req.user) {
      clauses.push('t.user_id = ?');
      params.push(req.user.id);
    }
    if (category) {
      clauses.push('t.category = ?');
      params.push(category);
    }
    if (colour) {
      clauses.push('LOWER(t.colour) LIKE ?');
      params.push(`%${colour.toLowerCase()}%`);
    }
    if (brand) {
      clauses.push('LOWER(t.brand) LIKE ?');
      params.push(`%${brand.toLowerCase()}%`);
    }
    if (location) {
      clauses.push('LOWER(t.location_name) LIKE ?');
      params.push(`%${location.toLowerCase()}%`);
    }
    if (status) {
      clauses.push('t.status = ?');
      params.push(status);
    }
    if (q) {
      clauses.push('(LOWER(t.item_name) LIKE ? OR LOWER(t.description) LIKE ? OR LOWER(COALESCE(t.brand, "")) LIKE ?)');
      const pat = `%${q.toLowerCase()}%`;
      params.push(pat, pat, pat);
    }

    const orderDir = sort === 'oldest' ? 'ASC' : 'DESC';
    const rows = db.prepare(`
      SELECT t.*, t.${dateCol} as item_date, p.full_name as reporter_name
      FROM ${table} t
      LEFT JOIN profiles p ON t.user_id = p.id
      WHERE ${clauses.join(' AND ')}
      ORDER BY t.created_at ${orderDir}
    `).all(...params) as any[];

    const withImages = attachImages(db, rows, itemType);
    return withImages.map((row) => ({
      ...sanitizeItemForPublic(row, req.user),
      item_type: itemType,
    }));
  };

  const lost = type === 'found' ? [] : queryItems('lost');
  const found = type === 'lost' ? [] : queryItems('found');

  res.json({ lost, found });
});

// Check duplicates before submission
router.post('/check-duplicate', requireAuth, (req: AuthRequest, res) => {
  const { type = 'lost', item_name = '', category = '', location_name = '', date = '' } = req.body || {};
  const duplicates = detectPotentialDuplicates({
    type: type === 'found' ? 'found' : 'lost',
    itemName: item_name,
    category,
    locationName: location_name,
    date,
  });
  res.json({ duplicates });
});

// POST /api/items/lost
router.post('/lost', requireAuth, uploadMiddleware.array('images', 5), async (req: AuthRequest, res) => {
  try {
    const body = req.body || {};
    if (!body.item_name || !body.category || !body.description || !body.date_lost || !body.location_name) {
      res.status(400).json({ error: 'Item name, category, description, date lost, and location are required.' });
      return;
    }

    const db = getDb();
    const id = `lost-${crypto.randomUUID().slice(0, 10)}`;
    const loc = db.prepare(`SELECT id FROM campus_locations WHERE LOWER(name) = LOWER(?)`).get(body.location_name) as { id: string } | undefined;
    const isSensitive = SENSITIVE_CATEGORIES.has(body.category) || body.is_sensitive === 'true' ? 1 : 0;

    db.prepare(`
      INSERT INTO lost_items (id, user_id, item_name, category, description, brand, colour, model_or_features, date_lost, time_lost, location_id, location_name, additional_details, confidential_details, contact_preference, is_sensitive, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'LOST')
    `).run(
      id,
      req.user!.id,
      body.item_name,
      body.category,
      body.description,
      body.brand || null,
      body.colour || null,
      body.model_or_features || null,
      body.date_lost,
      body.time_lost || null,
      loc?.id || null,
      body.location_name,
      body.additional_details || null,
      body.confidential_details || null,
      body.contact_preference || 'in_app',
      isSensitive
    );

    const files = (req.files as Express.Multer.File[]) || [];
    files.forEach((f, idx) => {
      db.prepare(`
        INSERT INTO item_images (id, item_type, lost_item_id, image_url, storage_path, mime_type, file_size, is_primary)
        VALUES (?, 'lost', ?, NULL, ?, ?, ?, ?)
      `).run(`img-${crypto.randomUUID().slice(0, 10)}`, id, `/uploads/items/${f.filename}`, f.path, f.size, idx === 0 ? 1 : 0);
    });

    recordStatusHistory({
      entityType: 'lost_item',
      entityId: id,
      previousStatus: null,
      newStatus: 'LOST',
      changedBy: req.user!.id,
      notes: 'Lost item report submitted',
    });

    const pipeline = await runMatchingPipelineForItem({
      sourceType: 'lost',
      itemId: id,
      triggeredByUserId: req.user!.id,
    });

    res.status(201).json({
      id,
      message: 'Lost item reported and AI Investigation Engine activated.',
      investigation: pipeline,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to submit lost item report.' });
  }
});

// POST /api/items/found
router.post('/found', requireAuth, uploadMiddleware.array('images', 5), async (req: AuthRequest, res) => {
  try {
    const body = req.body || {};
    if (!body.category || !body.description || !body.date_found || !body.location_name) {
      res.status(400).json({ error: 'Category, description, date found, and location are required.' });
      return;
    }

    const db = getDb();
    const id = `found-${crypto.randomUUID().slice(0, 10)}`;
    const itemName = body.item_name?.trim() || `Found ${body.colour ? body.colour + ' ' : ''}${body.category}`;
    const loc = db.prepare(`SELECT id FROM campus_locations WHERE LOWER(name) = LOWER(?)`).get(body.location_name) as { id: string } | undefined;
    const isSensitive = SENSITIVE_CATEGORIES.has(body.category) || body.is_sensitive === 'true' ? 1 : 0;

    db.prepare(`
      INSERT INTO found_items (id, user_id, item_name, category, description, brand, colour, distinctive_features, confidential_details, date_found, time_found, location_id, location_name, additional_info, is_sensitive, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'FOUND')
    `).run(
      id,
      req.user!.id,
      itemName,
      body.category,
      body.description,
      body.brand || null,
      body.colour || null,
      body.distinctive_features || null,
      body.confidential_details || null,
      body.date_found,
      body.time_found || null,
      loc?.id || null,
      body.location_name,
      body.additional_info || null,
      isSensitive
    );

    const files = (req.files as Express.Multer.File[]) || [];
    files.forEach((f, idx) => {
      db.prepare(`
        INSERT INTO item_images (id, item_type, lost_item_id, found_item_id, image_url, storage_path, mime_type, file_size, is_primary)
        VALUES (?, 'found', NULL, ?, ?, ?, ?, ?, ?)
      `).run(`img-${crypto.randomUUID().slice(0, 10)}`, id, `/uploads/items/${f.filename}`, f.path, f.size, idx === 0 ? 1 : 0);
    });

    recordStatusHistory({
      entityType: 'found_item',
      entityId: id,
      previousStatus: null,
      newStatus: 'FOUND',
      changedBy: req.user!.id,
      notes: 'Found item report submitted',
    });

    const pipeline = await runMatchingPipelineForItem({
      sourceType: 'found',
      itemId: id,
      triggeredByUserId: req.user!.id,
    });

    res.status(201).json({
      id,
      message: 'Found item submitted and AI Investigation Engine activated.',
      investigation: pipeline,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to submit found item report.' });
  }
});

// GET /api/items/:type/:id
router.get('/:type/:id', optionalAuth, (req: AuthRequest, res) => {
  const type = String(req.params.type);
  const id = String(req.params.id);
  if (type !== 'lost' && type !== 'found') {
    res.status(400).json({ error: 'Invalid item type' });
    return;
  }
  const db = getDb();
  const table = type === 'lost' ? 'lost_items' : 'found_items';
  const col = type === 'lost' ? 'lost_item_id' : 'found_item_id';
  const item = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) as any;
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  const images = db.prepare(`SELECT * FROM item_images WHERE ${col} = ?`).all(id);
  const analysis = db.prepare(`SELECT * FROM image_analysis WHERE item_type = ? AND item_id = ?`).all(type, id);
  const history = db.prepare(`SELECT * FROM item_status_history WHERE entity_id = ? ORDER BY created_at ASC`).all(id);

  res.json({
    item: sanitizeItemForPublic(item, req.user),
    images,
    analysis,
    history,
  });
});

export default router;
