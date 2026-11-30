import crypto from 'crypto';
import { config } from './config';

// Constant-time string comparison that does not leak length or prefix matches.
export function timingSafeEqualString(a: string, b: string): boolean {
  const aBuf = Buffer.from(String(a));
  const bBuf = Buffer.from(String(b));

  if (aBuf.length !== bBuf.length) {
    // Compare against ourselves anyway to avoid a fast-fail timing signal.
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

// Organizer key is accepted ONLY via the x-organizer-key header — never via
// query strings, which end up in logs, browser history and referrer headers.
export function isValidOrganizerKey(headerValue: unknown): boolean {
  if (typeof headerValue !== 'string' || headerValue.length === 0) return false;
  return timingSafeEqualString(headerValue, config.organizerKey);
}

// Security headers applied to every API response.
export function applySecurityHeaders(
  _req: unknown,
  res: {
    setHeader: (name: string, value: string) => void;
  },
  next: () => void
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // API responses must never be cached — they carry personal data.
  res.setHeader('Cache-Control', 'no-store');
  next();
}
