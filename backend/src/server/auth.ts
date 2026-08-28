import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { readDB, User } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-this-secret';

export interface AuthPayload {
  userId: string;
  phoneNumber: string;
  role: 'ADMIN' | 'MEMBER';
  memberId: string;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function generateToken(user: User): string {
  const payload: AuthPayload = {
    userId: user.id,
    phoneNumber: user.phoneNumber,
    role: user.role,
    memberId: user.memberId,
    fullName: user.fullName,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers['authorization'];
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required. No token provided.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    
    // Verify user is still active in DB
    const db = readDB();
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user || user.status !== 'ACTIVE') {
      res.status(403).json({ error: 'Account is inactive or no longer exists.' });
      return;
    }

    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
    return;
  }
  next();
}
