import { verifySessionToken } from '../_lib/auth.js';

export default function handler(req, res) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !verifySessionToken(token)) {
    res.status(401).json({ valid: false });
    return;
  }
  res.status(200).json({ valid: true });
}
