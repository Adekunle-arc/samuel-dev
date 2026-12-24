import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = import.meta.dirname;
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const CLAIM_FILE = '/tmp/as_portfolio_admin_claim.json';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ClaimRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readClaimRecord(): ClaimRecord | null {
  try {
    if (!fs.existsSync(CLAIM_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(CLAIM_FILE, 'utf8')) as ClaimRecord;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') return parsed;
  } catch {
    return null;
  }
  return null;
}

function hashPasscodeScrypt(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function constantTimeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function issueSessionToken(): string {
  const payload = JSON.stringify({ role: 'admin', iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 6 });
  const encoded = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!constantTimeMatch(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as { role?: string; exp?: number };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

const authAttempts = new Map<string, number[]>();
const contactAttempts = new Map<string, number[]>();

function isRateLimited(store: Map<string, number[]>, key: string, maxReq: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (store.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxReq) {
    store.set(key, recent);
    return true;
  }
  recent.push(now);
  store.set(key, recent);
  return false;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// API Routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/api/auth/status', (_req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  res.json({
    envConfigured: Boolean(envPasscode),
    hasPasscodeConfigured: Boolean(envPasscode) || Boolean(readClaimRecord()),
  });
});

app.post('/api/auth/setup-passcode', (req: Request, res: Response) => {
  if ((process.env.ADMIN_PASSCODE || '').trim()) {
    res.status(409).json({ error: 'Passcode is already managed via environment secrets.' });
    return;
  }
  if (readClaimRecord()) {
    res.status(409).json({ error: 'First-run passcode has already been claimed.' });
    return;
  }
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6 || passcode.length > 64) {
    res.status(400).json({ error: 'Passcode must be between 6 and 64 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  fs.writeFileSync(
    CLAIM_FILE,
    JSON.stringify({ salt, hash: hashPasscodeScrypt(passcode, salt), claimedAt: new Date().toISOString() }),
    { mode: 0o600 },
  );
  res.status(201).json({ ok: true, token: issueSessionToken() });
});

app.post('/api/auth/verify-passcode', (req: Request, res: Response) => {
  if (isRateLimited(authAttempts, req.ip || 'unknown', 12, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
    return;
  }
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'Passcode is required.' });
    return;
  }
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    if (!constantTimeMatch(passcode, envPasscode)) {
      res.status(401).json({ error: 'Invalid passcode.' });
      return;
    }
    res.json({ ok: true, token: issueSessionToken() });
    return;
  }
  const claim = readClaimRecord();
  if (!claim) {
    res.status(412).json({ error: 'No passcode configured yet. Complete first-run setup.' });
    return;
  }
  if (!constantTimeMatch(hashPasscodeScrypt(passcode, claim.salt), claim.hash)) {
    res.status(401).json({ error: 'Invalid passcode.' });
    return;
  }
  res.json({ ok: true, token: issueSessionToken() });
});

app.get('/api/auth/session', (req: Request, res: Response) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !verifySessionToken(token)) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({ valid: true });
});

app.post('/api/contact', (req: Request, res: Response) => {
  if (isRateLimited(contactAttempts, req.ip || 'unknown', 8, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait before sending another inquiry.' });
    return;
  }
  const body = req.body || {};
  if (typeof body._gotcha === 'string' && body._gotcha.trim().length > 0) {
    res.json({ ok: true });
    return;
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (name.length < 2 || name.length > 100) {
    res.status(400).json({ error: 'Please provide your full name (2-100 characters).' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 140) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (subject.length < 2 || subject.length > 160) {
    res.status(400).json({ error: 'Please provide a concise subject.' });
    return;
  }
  if (message.length < 5 || message.length > 3000) {
    res.status(400).json({ error: 'Please enter a message between 5 and 3000 characters.' });
    return;
  }
  res.status(200).json({ ok: true, receivedAt: new Date().toISOString() });
});

// Serve Firestore chunked binary media/PDF blobs
const ALLOWED_BLOB_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);
let cachedFbConfig: { projectId: string; firestoreDatabaseId: string } | null = null;
function getFbConfig() {
  if (cachedFbConfig) return cachedFbConfig;
  const raw = fs.readFileSync(path.resolve(ROOT_DIR, 'firebase-applet-config.json'), 'utf8');
  cachedFbConfig = JSON.parse(raw) as { projectId: string; firestoreDatabaseId: string };
  return cachedFbConfig;
}

app.get('/api/media/:blobId', async (req: Request, res: Response) => {
  const blobId = String(req.params.blobId || '');
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) {
    res.status(400).json({ error: 'Invalid media ID.' });
    return;
  }
  try {
    const cfg = getFbConfig();
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/uploaded_blobs/${encodeURIComponent(blobId)}`;
    const metaRes = await fetch(base);
    if (!metaRes.ok) {
      res.status(metaRes.status === 404 ? 404 : 502).json({ error: 'Media not found.' });
      return;
    }
    const metaDoc = (await metaRes.json()) as {
      fields?: {
        mimeType?: { stringValue?: string };
        fileName?: { stringValue?: string };
        chunkCount?: { integerValue?: string };
      };
    };
    const mimeType = metaDoc.fields?.mimeType?.stringValue || '';
    const fileName = (metaDoc.fields?.fileName?.stringValue || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
    const chunkCount = Number(metaDoc.fields?.chunkCount?.integerValue || '0');
    if (!ALLOWED_BLOB_MIMES.has(mimeType) || chunkCount < 1 || chunkCount > 30) {
      res.status(404).json({ error: 'Unsupported media record.' });
      return;
    }
    const parts = await Promise.all(
      Array.from({ length: chunkCount }, async (_, idx) => {
        const cRes = await fetch(`${base}/chunks/${idx}`);
        if (!cRes.ok) throw new Error(`Missing chunk ${idx}`);
        const cDoc = (await cRes.json()) as { fields?: { data?: { stringValue?: string } } };
        return cDoc.fields?.data?.stringValue || '';
      }),
    );
    const buffer = Buffer.from(parts.join(''), 'base64');
    res.setHeader('Content-Type', mimeType === 'image/jpg' ? 'image/jpeg' : mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (mimeType === 'application/pdf') res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Media serve error:', err);
    res.status(502).json({ error: 'Unable to load media asset.' });
  }
});

// Pure static HTML/CSS/JS hosting (NO Vite middleware!)
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

const PAGE_ROUTES: Record<string, string> = {
  '/': 'index.html',
  '/about': 'about.html',
  '/skills': 'skills.html',
  '/works': 'works.html',
  '/contact': 'contact.html',
  '/admin': 'admin.html',
};

for (const [route, file] of Object.entries(PAGE_ROUTES)) {
  app.get(route, (_req: Request, res: Response) => {
    res.sendFile(path.join(PUBLIC_DIR, file));
  });
}

app.get('/works/:slug', (_req: Request, res: Response) => {
  res.sendFile(path.join(PUBLIC_DIR, 'project.html'));
});

app.get('*', (req: Request, res: Response) => {
  if (req.path.startsWith('/api')) {
    res.status(404).json({ error: 'API route not found.' });
    return;
  }
  res.status(404).sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Static HTML/CSS/JS server listening on http://0.0.0.0:${PORT}`);
});
