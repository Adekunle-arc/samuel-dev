import { constantTimeMatch, hashPasscode, issueSessionToken, readClaimRecord, readJsonBody } from '../_lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = readJsonBody(req);
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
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
    res.status(200).json({ ok: true, token: issueSessionToken() });
    return;
  }
  const claim = readClaimRecord();
  if (!claim) {
    res.status(412).json({ error: 'No passcode configured yet. Complete first-run setup.' });
    return;
  }
  if (!constantTimeMatch(hashPasscode(passcode, claim.salt), claim.hash)) {
    res.status(401).json({ error: 'Invalid passcode.' });
    return;
  }
  res.status(200).json({ ok: true, token: issueSessionToken() });
}
