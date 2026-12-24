import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);

let cachedCfg = null;
function getCfg() {
  if (cachedCfg) return cachedCfg;
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
  cachedCfg = JSON.parse(raw);
  return cachedCfg;
}

export default async function handler(req, res) {
  const blobId = String(req.query?.blobId || '');
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) {
    res.status(400).json({ error: 'Invalid media ID.' });
    return;
  }
  try {
    const cfg = getCfg();
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/uploaded_blobs/${encodeURIComponent(blobId)}`;
    const metaRes = await fetch(base);
    if (!metaRes.ok) {
      res.status(metaRes.status === 404 ? 404 : 502).json({ error: 'Media not found.' });
      return;
    }
    const meta = await metaRes.json();
    const mimeType = meta.fields?.mimeType?.stringValue || '';
    const fileName = (meta.fields?.fileName?.stringValue || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
    const chunkCount = Number(meta.fields?.chunkCount?.integerValue || '0');
    if (!ALLOWED_MIMES.has(mimeType) || chunkCount < 1 || chunkCount > 30) {
      res.status(404).json({ error: 'Unsupported media record.' });
      return;
    }
    const parts = await Promise.all(
      Array.from({ length: chunkCount }, async (_, idx) => {
        const cRes = await fetch(`${base}/chunks/${idx}`);
        if (!cRes.ok) throw new Error(`Missing chunk ${idx}`);
        const cDoc = await cRes.json();
        return cDoc.fields?.data?.stringValue || '';
      }),
    );
    const buffer = Buffer.from(parts.join(''), 'base64');
    res.setHeader('Content-Type', mimeType === 'image/jpg' ? 'image/jpeg' : mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (mimeType === 'application/pdf') res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.status(200).send(buffer);
  } catch (err) {
    console.error('Vercel media error:', err);
    res.status(502).json({ error: 'Unable to load media asset.' });
  }
}
