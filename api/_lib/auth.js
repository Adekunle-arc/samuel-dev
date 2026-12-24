import crypto from 'node:crypto';
import fs from 'node:fs';

export const CLAIM_FILE = '/tmp/as_portfolio_admin_claim.json';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function readClaimRecord() {
  try {
    if (!fs.existsSync(CLAIM_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(CLAIM_FILE, 'utf8'));
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') return parsed;
  } catch {
    return null;
  }
  return null;
}

export function writeClaimRecord(salt, hash) {
  fs.writeFileSync(
    CLAIM_FILE,
    JSON.stringify({ salt, hash, claimedAt: new Date().toISOString() }),
    { mode: 0o600 },
  );
}

export function hashPasscode(passcode, salt) {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

export function constantTimeMatch(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function issueSessionToken() {
  const encoded = Buffer.from(
    JSON.stringify({ role: 'admin', iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 6 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!constantTimeMatch(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}
