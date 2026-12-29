import { Router } from 'express';
import multer from 'multer';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const isVercel = Boolean(process.env.VERCEL);
const uploadDir = isVercel
  ? path.join(os.tmpdir(), 'sitaraam-uploads')
  : path.resolve(process.cwd(), 'public', 'uploads');
if (!isVercel && !fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = isVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        cb(null, `sitaraam-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/upload', upload.array('images', 8), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const urls = files.map((f) =>
    isVercel && f.buffer
      ? `data:${f.mimetype};base64,${f.buffer.toString('base64')}`
      : `/uploads/${f.filename}`
  );
  res.json({ urls });
});

router.get('/stats', (_req, res) => {
  const totalOrders = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  const totalProducts = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  const registeredCustomers = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get() as { c: number }
  ).c;
  const guestOrderCustomers = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT LOWER(customer_email)) as c
         FROM orders
         WHERE LOWER(customer_email) NOT IN (SELECT LOWER(email) FROM users WHERE role = 'customer')`
      )
      .get() as { c: number }
  ).c;
  const totalCustomers = registeredCustomers + guestOrderCustomers;
  const totalSales = (
    db.prepare("SELECT COALESCE(SUM(total_amount), 0) as s FROM orders WHERE order_status != 'cancelled'").get() as {
      s: number;
    }
  ).s;

  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 8').all();
  const bestSellers = db
    .prepare('SELECT id, name, price, stock, popularity, images FROM products ORDER BY popularity DESC LIMIT 5')
    .all()
    .map((p: Record<string, unknown>) => ({
      ...p,
      images: typeof p.images === 'string' ? JSON.parse(p.images) : [],
    }));

  res.json({
    totalOrders,
    totalProducts,
    totalCustomers,
    totalSales,
    recentOrders,
    bestSellers,
  });
});

// Products CRUD
router.post('/products', (req, res) => {
  const b = req.body ?? {};
  if (!b.name || !b.price || !b.fabric || !b.color || !b.occasion) {
    res.status(400).json({ error: 'Name, price, fabric, color, and occasion are required.' });
    return;
  }

  const slug =
    (b.slug && String(b.slug).trim()) ||
    `${String(b.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

  const price = Number(b.price);
  const originalPrice = b.original_price ? Number(b.original_price) : null;
  const discountPercent =
    b.discount_percent !== undefined
      ? Number(b.discount_percent)
      : originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  const images = Array.isArray(b.images) && b.images.length > 0 ? b.images : ['/images/saree-kanjivaram-maroon.jpg'];

  const result = db
    .prepare(
      `INSERT INTO products (
        name, slug, category_id, description, price, original_price, discount_percent,
        fabric, saree_length, blouse_details, color, occasion, care_instructions,
        stock, images, is_new_arrival, is_best_seller, offers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.name).trim(),
      slug,
      b.category_id ? Number(b.category_id) : null,
      String(b.description || '').trim(),
      price,
      originalPrice,
      discountPercent,
      String(b.fabric).trim(),
      String(b.saree_length || '5.5 meters (plus 0.8m unstitched blouse)').trim(),
      String(b.blouse_details || '0.8 meters matching unstitched silk blouse piece').trim(),
      String(b.color).trim(),
      String(b.occasion).trim(),
      String(b.care_instructions || 'Dry clean only.').trim(),
      Number(b.stock ?? 10),
      JSON.stringify(images),
      b.is_new_arrival ? 1 : 0,
      b.is_best_seller ? 1 : 0,
      b.offers ? String(b.offers).trim() : null
    );

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ product });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = req.body ?? {};
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const price = Number(b.price);
  const originalPrice = b.original_price ? Number(b.original_price) : null;
  const discountPercent =
    b.discount_percent !== undefined
      ? Number(b.discount_percent)
      : originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  db.prepare(
    `UPDATE products SET
      name = ?, category_id = ?, description = ?, price = ?, original_price = ?, discount_percent = ?,
      fabric = ?, saree_length = ?, blouse_details = ?, color = ?, occasion = ?, care_instructions = ?,
      stock = ?, images = ?, is_new_arrival = ?, is_best_seller = ?, offers = ?
     WHERE id = ?`
  ).run(
    String(b.name).trim(),
    b.category_id ? Number(b.category_id) : null,
    String(b.description || '').trim(),
    price,
    originalPrice,
    discountPercent,
    String(b.fabric).trim(),
    String(b.saree_length || '5.5 meters').trim(),
    String(b.blouse_details || '').trim(),
    String(b.color).trim(),
    String(b.occasion).trim(),
    String(b.care_instructions || 'Dry clean only.').trim(),
    Number(b.stock ?? 0),
    JSON.stringify(
      Array.isArray(b.images) && b.images.length > 0 ? b.images : ['/images/saree-kanjivaram-maroon.jpg']
    ),
    b.is_new_arrival ? 1 : 0,
    b.is_best_seller ? 1 : 0,
    b.offers ? String(b.offers).trim() : null,
    id
  );

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product });
});

router.delete('/products/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// Categories CRUD
router.post('/categories', (req, res) => {
  const { name, description, image_url, display_order } = req.body ?? {};
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const result = db
    .prepare('INSERT INTO categories (name, slug, description, image_url, display_order) VALUES (?, ?, ?, ?, ?)')
    .run(
      String(name).trim(),
      slug,
      description || '',
      image_url || '/images/saree-kanjivaram-maroon.jpg',
      Number(display_order ?? 11)
    );
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ category });
});

router.delete('/categories/:id', (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// Orders Management
router.get('/orders', (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all() as Array<
    Record<string, unknown>
  >;
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({
    orders: orders.map((o) => ({
      ...o,
      items: getItems.all(Number(o.id)),
    })),
  });
});

router.put('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const { order_status, payment_status, delivery_status, tracking_number } = req.body ?? {};
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | { order_status: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  db.prepare(
    `UPDATE orders SET
      order_status = COALESCE(?, order_status),
      payment_status = COALESCE(?, payment_status),
      delivery_status = COALESCE(?, delivery_status),
      tracking_number = COALESCE(?, tracking_number),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(order_status ?? null, payment_status ?? null, delivery_status ?? null, tracking_number ?? null, id);

  // Restore stock if transitioning to cancelled
  if (order_status === 'cancelled' && existing.order_status !== 'cancelled') {
    const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(id) as Array<{
      product_id: number | null;
      quantity: number;
    }>;
    const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const item of items) {
      if (item.product_id) restore.run(item.quantity, item.product_id);
    }
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  res.json({ order: { ...order, items } });
});

// Customers Management
router.get('/customers', (_req, res) => {
  const registered = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
              COUNT(o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id OR LOWER(u.email) = LOWER(o.customer_email)
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all();

  const guestCustomers = db
    .prepare(
      `SELECT -MIN(id) as id,
              MAX(customer_name) as name,
              LOWER(customer_email) as email,
              MAX(customer_phone) as phone,
              MIN(created_at) as created_at,
              COUNT(id) as order_count,
              COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) as total_spent
       FROM orders
       WHERE LOWER(customer_email) NOT IN (SELECT LOWER(email) FROM users WHERE role = 'customer')
       GROUP BY LOWER(customer_email)
       ORDER BY created_at DESC`
    )
    .all();

  res.json({ customers: [...registered, ...guestCustomers] });
});

// Site Settings & CMS
router.put('/settings', (req, res) => {
  const updates = req.body as Record<string, string>;
  const upsert = db.prepare(
    'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const [k, v] of Object.entries(updates)) {
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      upsert.run(k, String(v));
    }
  }
  res.json({ success: true });
});

// Testimonials CRUD
router.post('/testimonials', (req, res) => {
  const { customer_name, location, saree_purchased, quote, rating, is_demo } = req.body ?? {};
  if (!customer_name || !quote) {
    res.status(400).json({ error: 'Customer name and testimonial quote are required.' });
    return;
  }
  const result = db
    .prepare(
      'INSERT INTO testimonials (customer_name, location, saree_purchased, quote, rating, is_demo) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(customer_name).trim(),
      String(location || 'India').trim(),
      String(saree_purchased || 'Designer Saree').trim(),
      String(quote).trim(),
      Number(rating ?? 5),
      is_demo ? 1 : 0
    );
  const testimonial = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ testimonial });
});

router.delete('/testimonials/:id', (req, res) => {
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

export default router;
