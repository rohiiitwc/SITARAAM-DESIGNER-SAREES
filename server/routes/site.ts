import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

router.get('/site', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const r of rows) {
    settings[r.key] = r.value;
  }
  const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY id DESC').all();
  res.json({ settings, testimonials });
});

router.post('/newsletter', (req, res) => {
  const { email } = req.body ?? {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const normalized = String(email).trim().toLowerCase();
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(normalized);
  res.json({ message: 'Thank you for subscribing to SITARAAM DESIGNER SAREES.' });
});

export default router;
