import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'tomascurado7@gmail.com').toLowerCase();

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminEmail?: string;
}

export function createAdminSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.toLowerCase(),
      role: 'admin',
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  return `adm.${payload}.${signature}`;
}

export function verifyAdminSessionToken(token: string): { email: string; role: string } | null {
  if (!token.startsWith('adm.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [, payload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(providedSig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.role !== 'admin' || parsed.email?.toLowerCase() !== ADMIN_EMAIL) return null;
    return { email: parsed.email, role: 'admin' };
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing admin credentials' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  // 1. Check signed server admin session token
  const session = verifyAdminSessionToken(token);
  if (session) {
    req.adminEmail = session.email;
    return next();
  }

  // 2. Otherwise verify Firebase ID token and enforce admin email
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    if (decodedToken.email?.toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Forbidden: Admin privileges required' });
    }
    req.user = decodedToken;
    req.adminEmail = decodedToken.email.toLowerCase();
    return next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized: Invalid admin token' });
  }
};
