import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { initDatabase, db } from './db.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import siteRoutes from './routes/site.js';
import chatRoutes from './routes/chat.js';

initDatabase();

const app = express();

app.use(cors());
app.use(
  express.json({
    limit: '5mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  })
);

// Prevent CDN/browser caching on dynamic API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  next();
});

// Serve uploaded images and public assets locally
app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads')));
app.use('/images', express.static(path.resolve(process.cwd(), 'public', 'images')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', siteRoutes);
app.use('/api/chat', chatRoutes);

// SEO Sitemap
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const products = db.prepare('SELECT slug, created_at FROM products').all() as Array<{ slug: string; created_at: string }>;
  const categories = db.prepare('SELECT slug FROM categories').all() as Array<{ slug: string }>;

  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/sarees`,
    `${baseUrl}/about`,
    `${baseUrl}/contact`,
    ...categories.map((c) => `${baseUrl}/sarees?category=${c.slug}`),
    ...products.map((p) => `${baseUrl}/saree/${p.slug}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`;

  res.header('Content-Type', 'application/xml');
  res.send(xml);
});

// Local production static frontend serving (Vercel serves dist/ via CDN)
if (!process.env.VERCEL) {
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

export default app;
