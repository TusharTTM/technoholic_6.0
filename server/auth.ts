import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { config } from './config.ts';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

let userLock: Promise<void> = Promise.resolve();

function withUserLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = userLock.then(fn, fn);
  userLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function ensureUsersFile(): Promise<UserRecord[]> {
  await fs.mkdir(path.dirname(config.usersPath), { recursive: true });
  try {
    const raw = await fs.readFile(config.usersPath, 'utf-8');
    return JSON.parse(raw) as UserRecord[];
  } catch {
    await fs.writeFile(config.usersPath, '[]', 'utf-8');
    return [];
  }
}

export async function createUser(
  fullName: string,
  email: string,
  password: string
): Promise<{ user?: Omit<UserRecord, 'passwordHash'>; error?: string }> {
  return withUserLock(async () => {
    const users = await ensureUsersFile();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existing) {
      return { error: 'An account with this email already exists.' };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser: UserRecord = {
      id: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    await fs.writeFile(config.usersPath, JSON.stringify(users, null, 2), 'utf-8');

    return {
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        createdAt: newUser.createdAt,
      },
    };
  });
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<{ user?: Omit<UserRecord, 'passwordHash'>; error?: string }> {
  const users = await ensureUsersFile();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    return { error: 'Invalid email or password.' };
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return { error: 'Invalid email or password.' };
  }

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt,
    },
  };
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token =
    req.cookies?.technoholic_token ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null);

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
}
