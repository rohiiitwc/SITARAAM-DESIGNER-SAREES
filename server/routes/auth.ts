import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { db } from '../db.js';
import { requireAuth, signToken, type AuthRequest } from '../auth.js';

const router = Router();
const otpStore = new Map<
  string,
  { userId: number; otpHash: string; expiresAt: number; attempts: number }
>();

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

async function sendOtpEmail(toEmail: string, customerName: string, otp: string): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return false;

  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.SMTP_FROM || user;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"SITARAAM DESIGNER SAREES" <${from}>`,
    to: toEmail,
    subject: 'Your Password Reset OTP — SITARAAM DESIGNER SAREES',
    html: `
      <div style="font-family: Georgia, serif; background:#FFF8EA; color:#38251D; padding:24px; border:1px solid #C6A15B; border-radius:12px; max-width:480px; margin:auto;">
        <h2 style="color:#641B2E; margin:0 0 8px;">Namaste ${customerName},</h2>
        <p style="font-family: Arial, sans-serif; font-size:14px; line-height:1.6;">
          Use the following 6-digit One-Time Password (OTP) to reset your <strong>SITARAAM DESIGNER SAREES</strong> account password. This OTP is valid for 10 minutes.
        </p>
        <div style="background:#641B2E; color:#FFF8EA; font-size:28px; font-weight:bold; letter-spacing:8px; text-align:center; padding:14px; border-radius:8px; margin:18px 0;">
          ${otp}
        </div>
        <p style="font-family: Arial, sans-serif; font-size:12px; color:#641B2E;">
          If you did not request a password reset, please ignore this email.
        </p>
      </div>
    `,
  });

  return true;
}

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

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body ?? {};
  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db
    .prepare('SELECT id, name FROM users WHERE email = ?')
    .get(normalizedEmail) as { id: number; name: string } | undefined;

  if (!user) {
    res.json({ message: 'If an account exists for that email, a 6-digit OTP has been sent.' });
    return;
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  otpStore.set(normalizedEmail, {
    userId: user.id,
    otpHash: hashOtp(otp),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
  });

  try {
    const emailSent = await sendOtpEmail(normalizedEmail, user.name, otp);
    res.json({
      message: emailSent
        ? 'A 6-digit OTP has been sent to your email address. Valid for 10 minutes.'
        : 'SMTP is not configured in .env yet. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS to deliver OTP emails.',
      emailSent,
      demoOtp: !emailSent && process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch {
    res.status(500).json({ error: 'Unable to send OTP email. Please check SMTP configuration.' });
  }
});

router.post('/reset-password', (req, res) => {
  const { email, otp, newPassword } = req.body ?? {};
  if (!email || !otp || !newPassword || String(newPassword).length < 6) {
    res.status(400).json({ error: 'Email, 6-digit OTP, and new password (min 6 chars) are required.' });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const entry = otpStore.get(normalizedEmail);
  if (!entry || entry.expiresAt < Date.now()) {
    otpStore.delete(normalizedEmail);
    res.status(400).json({ error: 'OTP has expired or was not requested. Please request a new OTP.' });
    return;
  }

  entry.attempts += 1;
  if (entry.attempts > 5) {
    otpStore.delete(normalizedEmail);
    res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
    return;
  }

  if (hashOtp(String(otp).trim()) !== entry.otpHash) {
    res.status(400).json({ error: 'Invalid 6-digit OTP. Please check and try again.' });
    return;
  }

  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, entry.userId);
  otpStore.delete(normalizedEmail);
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
