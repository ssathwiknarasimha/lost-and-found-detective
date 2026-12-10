import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { getDb } from '../db/schema.js';
import { env } from '../config/env.js';

/**
 * AGENT 5: NOTIFICATION & RECOVERY AGENT
 * Dispatches in-app notifications, sends SMTP emails when configured,
 * and records audit trail status transitions.
 */
export async function dispatchNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: string;
  linkUrl?: string;
}): Promise<void> {
  const db = getDb();
  const id = `notif-${crypto.randomUUID().slice(0, 10)}`;
  let emailSent = 0;

  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    try {
      const user = db.prepare(`SELECT u.email, p.notification_email_enabled FROM users u LEFT JOIN profiles p ON u.id = p.id WHERE u.id = ?`).get(params.userId) as any;
      if (user?.email && user?.notification_email_enabled !== 0) {
        const transporter = nodemailer.createTransport({
          host: env.smtpHost,
          port: env.smtpPort,
          secure: env.smtpPort === 465,
          auth: { user: env.smtpUser, pass: env.smtpPass },
        });
        await transporter.sendMail({
          from: env.smtpFrom,
          to: user.email,
          subject: `[Lost & Found Detective] ${params.title}`,
          text: `${params.message}\n\nView investigation: ${env.corsOrigin}${params.linkUrl || '/notifications'}`,
        });
        emailSent = 1;
      }
    } catch {
      // Non-blocking email fallback
    }
  }

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, is_read, email_sent)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(id, params.userId, params.title, params.message, params.type, params.linkUrl || '/notifications', emailSent);
}

export function recordStatusHistory(params: {
  entityType: 'lost_item' | 'found_item' | 'claim' | 'match';
  entityId: string;
  previousStatus: string | null;
  newStatus: string;
  changedBy?: string | null;
  notes: string;
}): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO item_status_history (id, entity_type, entity_id, previous_status, new_status, changed_by, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    `hist-${crypto.randomUUID().slice(0, 10)}`,
    params.entityType,
    params.entityId,
    params.previousStatus,
    params.newStatus,
    params.changedBy || null,
    params.notes
  );
}
