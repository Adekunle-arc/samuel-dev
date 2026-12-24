import crypto from 'node:crypto';
import { hashPasscode, issueSessionToken, readClaimRecord, readJsonBody, writeClaimRecord } from '../_lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  if ((process.env.ADMIN_PASSCODE || '').trim()) {
    res.status(409).json({ error: 'Passcode is already managed via environment secrets.' });
    return;
  }
  if (readClaimRecord()) {
    res.status(409).json({ error: 'First-run passcode has already been claimed.' });
    return;
  }
  const body = readJsonBody(req);
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  if (passcode.length < 6 || passcode.length > 64) {
    res.status(400).json({ error: 'Passcode must be between 6 and 64 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  writeClaimRecord(salt, hashPasscode(passcode, salt));
  res.status(201).json({ ok: true, token: issueSessionToken() });
}
