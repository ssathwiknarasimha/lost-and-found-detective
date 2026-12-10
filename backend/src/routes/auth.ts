import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { getDb } from '../db/schema.js';
import { AuthRequest, authLimiter, requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(2),
  student_id_code: z.string().optional(),
  department: z.string().optional(),
  phone: z.string().optional(),
});

router.post('/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const { email, password, full_name, student_id_code, department, phone } = parsed.data;
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = `usr-${crypto.randomUUID().slice(0, 10)}`;
  const hash = bcrypt.hashSync(password, 10);
  const isCollegeEmail = email.toLowerCase().endsWith('.edu') || email.toLowerCase().includes('campus');

  db.prepare(`INSERT INTO users (id, email, password_hash, role, email_verified) VALUES (?, ?, ?, 'student', ?)`).run(
    id,
    email.toLowerCase(),
    hash,
    isCollegeEmail ? 1 : 0
  );
  db.prepare(`INSERT INTO profiles (id, full_name, student_id_code, department, phone, contact_preference) VALUES (?, ?, ?, ?, ?, 'both')`).run(
    id,
    full_name,
    student_id_code || null,
    department || 'General',
    phone || null
  );

  const token = signToken({ id, email: email.toLowerCase(), role: 'student', full_name });
  res.status(201).json({
    token,
    user: { id, email: email.toLowerCase(), role: 'student', full_name, email_verified: isCollegeEmail },
  });
});

router.post('/login', authLimiter, (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = getDb();
  const user = db.prepare(`
    SELECT u.*, p.full_name, p.student_id_code, p.department, p.contact_preference
    FROM users u
    LEFT JOIN profiles p ON u.id = p.id
    WHERE LOWER(u.email) = LOWER(?)
  `).get(email) as any;

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!user.is_active) {
    res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
    return;
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role, full_name: user.full_name });
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      student_id_code: user.student_id_code,
      department: user.department,
      contact_preference: user.contact_preference,
      email_verified: Boolean(user.email_verified),
    },
  });
});

router.post('/forgot-password', authLimiter, (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    res.status(400).json({ error: 'Please enter your registered email address.' });
    return;
  }
  // Always return a safe, non-enumerating confirmation message
  res.json({
    message: 'If an account matches that email, password reset instructions have been queued.',
    demoNote: 'In local hackathon mode, demo accounts use password: Detective@2026',
  });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const profile = db.prepare(`
    SELECT u.id, u.email, u.role, u.email_verified, u.created_at,
           p.full_name, p.student_id_code, p.department, p.phone, p.contact_preference, p.notification_email_enabled
    FROM users u
    LEFT JOIN profiles p ON u.id = p.id
    WHERE u.id = ?
  `).get(req.user!.id);

  if (!profile) {
    res.status(404).json({ error: 'User profile not found' });
    return;
  }
  res.json({ user: profile });
});

router.put('/profile', requireAuth, (req: AuthRequest, res) => {
  const { full_name, student_id_code, department, phone, contact_preference, notification_email_enabled } = req.body || {};
  const db = getDb();
  db.prepare(`
    UPDATE profiles
    SET full_name = COALESCE(?, full_name),
        student_id_code = COALESCE(?, student_id_code),
        department = COALESCE(?, department),
        phone = COALESCE(?, phone),
        contact_preference = COALESCE(?, contact_preference),
        notification_email_enabled = COALESCE(?, notification_email_enabled),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    full_name ?? null,
    student_id_code ?? null,
    department ?? null,
    phone ?? null,
    contact_preference ?? null,
    typeof notification_email_enabled === 'boolean' ? (notification_email_enabled ? 1 : 0) : null,
    req.user!.id
  );
  res.json({ message: 'Profile updated successfully.' });
});

export default router;
