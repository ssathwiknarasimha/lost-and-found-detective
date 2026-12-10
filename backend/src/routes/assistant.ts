import { Router } from 'express';
import { getDb } from '../db/schema.js';
import { AuthRequest, requireAuth, sanitizeItemForPublic } from '../middleware/auth.js';
import { env } from '../config/env.js';

const router = Router();

/**
 * AI Detective Assistant:
 * Answers student/admin queries using ONLY reports the user is authorised to access.
 */
router.post('/query', requireAuth, async (req: AuthRequest, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const db = getDb();
  const q = message.toLowerCase();
  const isPrivileged = req.user!.role === 'admin' || req.user!.role === 'coordinator';

  // Fetch authorised items
  const myLost = db.prepare(`SELECT id, item_name, category, colour, location_name, date_lost, status FROM lost_items WHERE user_id = ?`).all(req.user!.id) as any[];
  const foundAll = db.prepare(`SELECT * FROM found_items WHERE status != 'RECOVERED'`).all() as any[];
  const safeFound = foundAll.map((f) => sanitizeItemForPublic(f, req.user));

  const myMatches = db.prepare(`
    SELECT m.id, m.overall_score, m.match_category, l.item_name, f.location_name, m.status
    FROM ai_matches m
    JOIN lost_items l ON m.lost_item_id = l.id
    JOIN found_items f ON m.found_item_id = f.id
    ${isPrivileged ? '' : 'WHERE l.user_id = ?'}
    ORDER BY m.overall_score DESC LIMIT 5
  `).all(...(isPrivileged ? [] : [req.user!.id])) as any[];

  // Optional Gemini conversational response grounded in authorised context
  if (env.geminiApiKey) {
    try {
      const context = {
        userRole: req.user!.role,
        myLostReports: myLost,
        myActiveMatches: myMatches,
        publicFoundCatalog: safeFound.slice(0, 12).map((f) => ({
          id: f.id,
          name: f.is_sensitive ? `[Protected] ${f.category}` : f.item_name,
          category: f.category,
          colour: f.colour,
          location: f.location_name,
          date: f.date_found,
        })),
      };
      const prompt = `You are the AI Detective Assistant for a college Lost & Found platform. Answer the user's question concisely and helpfully using ONLY the authorised JSON context below. Never invent items or reveal sensitive personal info.\nContext: ${JSON.stringify(context)}\nUser Question: ${message}`;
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
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          res.json({ reply, mode: `gemini:${env.geminiModel}`, references: myMatches.slice(0, 3) });
          return;
        }
      }
    } catch {
      // Fall back to deterministic assistant
    }
  }

  // Deterministic grounded assistant
  let reply = '';
  const references: any[] = [];

  if (q.includes('notification') || q.includes('after') || q.includes('what should i do')) {
    reply =
      'After receiving a match notification: 1) Open the Potential Match page to inspect the AI score breakdown and explainable attributes. 2) Click "Verify Ownership" to answer 2–3 confidential verification questions. 3) Once approved by the Ownership Verification Agent (or Administrator), visit the Administrative Block Lost & Found Desk with your Student ID to collect your item.';
  } else if (q.includes('match') || q.includes('id card') || q.includes('wallet')) {
    if (myMatches.length > 0) {
      reply = `I found ${myMatches.length} active match(es) in your authorised records:\n` +
        myMatches.map((m) => `• ${m.item_name} — ${m.overall_score}% (${m.match_category}, Status: ${m.status})`).join('\n');
      references.push(...myMatches.slice(0, 3));
    } else {
      reply = 'You currently have no active AI matches. Try submitting a Lost Item report with a photo so our 5 agents can investigate.';
    }
  } else {
    // Keyword search over authorised found items
    const keywords = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
    const hits = safeFound.filter((f) => {
      const blob = `${f.item_name} ${f.category} ${f.colour || ''} ${f.location_name}`.toLowerCase();
      return keywords.some((kw) => blob.includes(kw));
    });

    if (hits.length > 0) {
      reply = `I searched our authorised found-item records and found ${hits.length} relevant item(s):\n` +
        hits.slice(0, 4).map((h) => `• ${h.is_sensitive ? `[Protected] ${h.category}` : h.item_name} — found at ${h.location_name} on ${h.date_found} (Status: ${h.status})`).join('\n') +
        '\n\nTo claim an item, submit a Lost Item report or open your Potential Matches tab.';
    } else {
      reply = `I checked your ${myLost.length} lost report(s) and ${safeFound.length} active found items, but didn't find an exact keyword match for "${message}". You can report your lost item with a photograph to trigger our full 5-agent investigation.`;
    }
  }

  res.json({ reply, mode: 'local-heuristic', references });
});

export default router;
