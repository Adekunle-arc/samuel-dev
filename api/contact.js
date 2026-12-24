import { readJsonBody } from './_lib/auth.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = readJsonBody(req);
  if (typeof body._gotcha === 'string' && body._gotcha.trim()) {
    res.status(200).json({ ok: true });
    return;
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Please provide your full name (2-100 characters).' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 140) return res.status(400).json({ error: 'Please provide a valid email address.' });
  if (subject.length < 2 || subject.length > 160) return res.status(400).json({ error: 'Please provide a concise subject.' });
  if (message.length < 5 || message.length > 3000) return res.status(400).json({ error: 'Please enter a message between 5 and 3000 characters.' });

  res.status(200).json({ ok: true, receivedAt: new Date().toISOString() });
}
