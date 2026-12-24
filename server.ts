import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = import.meta.dirname;
const CLAIM_FILE = '/tmp/as_portfolio_admin_claim.json';

// Runtime-only HMAC secret fallback (not persisted to disk or .env.example)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ClaimRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readClaimRecord(): ClaimRecord | null {
  try {
    if (!fs.existsSync(CLAIM_FILE)) return null;
    const raw = fs.readFileSync(CLAIM_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ClaimRecord;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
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
  const payload = JSON.stringify({
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 6, // 6 hours
  });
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
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

// Simple in-memory sliding window rate limiters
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

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // -------------------------------------------------------------------------
  // API Routes
  // -------------------------------------------------------------------------
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const claimed = readClaimRecord();
    res.json({
      envConfigured: Boolean(envPasscode),
      hasPasscodeConfigured: Boolean(envPasscode) || Boolean(claimed),
    });
  });

  app.post('/api/auth/setup-passcode', (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(409).json({ error: 'Passcode is already managed via environment secrets.' });
      return;
    }
    const existingClaim = readClaimRecord();
    if (existingClaim) {
      res.status(409).json({ error: 'First-run passcode has already been claimed.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be between 6 and 64 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeScrypt(passcode, salt);
    const record: ClaimRecord = { salt, hash, claimedAt: new Date().toISOString() };
    fs.writeFileSync(CLAIM_FILE, JSON.stringify(record), { mode: 0o600 });

    const token = issueSessionToken();
    res.status(201).json({ ok: true, token });
  });

  app.post('/api/auth/verify-passcode', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(authAttempts, clientIp, 12, 15 * 60 * 1000)) {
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

    const derived = hashPasscodeScrypt(passcode, claim.salt);
    if (!constantTimeMatch(derived, claim.hash)) {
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
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(contactAttempts, clientIp, 8, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before sending another inquiry.' });
      return;
    }

    const body = req.body || {};
    // Honeypot anti-spam trap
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

    res.status(200).json({
      ok: true,
      receivedAt: new Date().toISOString(),
    });
  });

  // Serve chunked binary media/PDF blobs stored persistently in Firestore
  const ALLOWED_BLOB_MIMES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/pdf',
  ]);

  let cachedFbConfig: { projectId: string; firestoreDatabaseId: string } | null = null;
  function getFbConfig() {
    if (cachedFbConfig) return cachedFbConfig;
    const raw = fs.readFileSync(path.resolve(ROOT_DIR, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId: string; firestoreDatabaseId: string };
    cachedFbConfig = parsed;
    return parsed;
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

      const chunkPromises = Array.from({ length: chunkCount }, async (_, idx) => {
        const cRes = await fetch(`${base}/chunks/${idx}`);
        if (!cRes.ok) throw new Error(`Missing chunk ${idx}`);
        const cDoc = (await cRes.json()) as { fields?: { data?: { stringValue?: string } } };
        return cDoc.fields?.data?.stringValue || '';
      });

      const parts = await Promise.all(chunkPromises);
      const base64 = parts.join('');
      if (!base64) {
        res.status(404).json({ error: 'Empty media payload.' });
        return;
      }

      const buffer = Buffer.from(base64, 'base64');
      res.setHeader('Content-Type', mimeType === 'image/jpg' ? 'image/jpeg' : mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      if (mimeType === 'application/pdf') {
        res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
      }
      res.send(buffer);
    } catch (err) {
      console.error('Media serve error:', err);
      res.status(502).json({ error: 'Unable to load media asset.' });
    }
  });

  // -------------------------------------------------------------------------
  // Vite Dev Middleware or Production Static Hosting
  // -------------------------------------------------------------------------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response, next: NextFunction) => {
      if (_req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
