import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

export interface AuthUser {
  id: string;
  email: string;
  role: 'student' | 'admin' | 'coordinator';
  full_name?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthUser;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), env.jwtSecret) as AuthUser;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

export function requireRole(...roles: Array<'student' | 'admin' | 'coordinator'>) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please wait 15 minutes.' },
});

/**
 * Privacy Protection: Never expose confidential_details, phone, email, or personal IDs
 * to unauthorized users in public listings.
 */
export function sanitizeItemForPublic<T extends Record<string, any>>(
  item: T,
  viewer?: AuthUser
): T {
  const isPrivileged =
    viewer && (viewer.role === 'admin' || viewer.role === 'coordinator' || viewer.id === item.user_id);

  const copy: Record<string, any> = { ...item };
  if (!isPrivileged) {
    delete copy.confidential_details;
    delete copy.user_email;
    delete copy.user_phone;
    if (copy.is_sensitive) {
      copy.description = '[Privacy Protected] Sensitive item details are masked until ownership verification.';
      copy.model_or_features = '[Masked for Privacy]';
      copy.distinctive_features = '[Masked for Privacy]';
      copy.additional_details = '';
      copy.additional_info = '';
    }
  }
  return copy as T;
}
