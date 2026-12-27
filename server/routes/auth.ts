import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, signToken, type AuthRequest } from '../auth.js';

const router = Router();
const resetTokens = new Map<string, { userId: number; expiresAt: number }>();

router.post('/register', (req, res) => {
  const { name, email, phone, password } = req.body ?? {};
  if (!name || !email || !password || String(password).length < 6) {
    res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const result = db
    .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(String(name).trim(), normalizedEmail, phone ? String(phone).trim() : null, hash, 'customer');

  const userId = Number(result.lastInsertRowid);
  const token = signToken({ userId, email: normalizedEmail, role: 'customer' });

  res.status(201).json({
    token,
    user: { id: userId, name: String(name).trim(), email: normalizedEmail, phone: phone || '', role: 'customer' },
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db
    .prepare('SELECT id, name, email, phone, password_hash, role FROM users WHERE email = ?')
    .get(normalizedEmail) as
    | { id: number; name: string; email: string; phone: string | null; password_hash: string; role: 'customer' | 'admin' }
    | undefined;

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone || '', role: user.role },
  });
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body ?? {};
  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: number } | undefined;

  if (!user) {
    res.json({ message: 'If an account exists for that email, a reset link has been prepared.' });
    return;
  }

  const token = crypto.randomBytes(24).toString('hex');
  resetTokens.set(token, { userId: user.id, expiresAt: Date.now() + 15 * 60 * 1000 });

  res.json({
    message: 'Password reset token generated. Use it within 15 minutes to set a new password.',
    demoResetToken: process.env.NODE_ENV !== 'production' ? token : undefined,
  });
});

router.post('/reset-password', (req, res) => {
  const { token, newPassword } = req.body ?? {};
  if (!token || !newPassword || String(newPassword).length < 6) {
    res.status(400).json({ error: 'Valid reset token and new password (min 6 chars) are required.' });
    return;
  }
  const entry = resetTokens.get(String(token));
  if (!entry || entry.expiresAt < Date.now()) {
    res.status(400).json({ error: 'Reset token is invalid or expired.' });
    return;
  }

  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, entry.userId);
  resetTokens.delete(String(token));
  res.json({ message: 'Password updated successfully. You may now sign in.' });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user });
});

router.put('/profile', requireAuth, (req: AuthRequest, res) => {
  const { name, phone } = req.body ?? {};
  if (!name || String(name).trim().length < 2) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
    String(name).trim(),
    phone ? String(phone).trim() : null,
    req.user!.userId
  );
  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(req.user!.userId);
  res.json({ user });
});

router.get('/addresses', requireAuth, (req: AuthRequest, res) => {
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user!.userId);
  res.json({ addresses });
});

router.post('/addresses', requireAuth, (req: AuthRequest, res) => {
  const { full_name, phone, address_line, city, state, pincode, is_default } = req.body ?? {};
  if (!full_name || !phone || !address_line || !city || !state || !pincode) {
    res.status(400).json({ error: 'All address fields are required.' });
    return;
  }
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.userId);
  }
  const result = db
    .prepare(
      'INSERT INTO addresses (user_id, full_name, phone, address_line, city, state, pincode, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.user!.userId,
      String(full_name).trim(),
      String(phone).trim(),
      String(address_line).trim(),
      String(city).trim(),
      String(state).trim(),
      String(pincode).trim(),
      is_default ? 1 : 0
    );
  const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ address });
});

router.delete('/addresses/:id', requireAuth, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.userId);
  res.json({ success: true });
});

export default router;
