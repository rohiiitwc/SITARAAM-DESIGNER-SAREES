import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

function parseProduct(row: Record<string, unknown>) {
  return {
    ...row,
    images: typeof row.images === 'string' ? JSON.parse(row.images) : [],
    is_new_arrival: Boolean(row.is_new_arrival),
    is_best_seller: Boolean(row.is_best_seller),
  };
}

router.get('/categories', (_req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order ASC, id ASC').all();
  res.json({ categories });
});

router.get('/products', (req, res) => {
  const {
    q,
    category,
    fabric,
    color,
    occasion,
    minPrice,
    maxPrice,
    isNewArrival,
    isBestSeller,
    sort = 'newest',
  } = req.query;

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR p.fabric LIKE ? OR p.color LIKE ? OR p.occasion LIKE ?)');
    params.push(term, term, term, term, term);
  }
  if (category && String(category) !== 'all') {
    conditions.push('c.slug = ?');
    params.push(String(category));
  }
  if (fabric && String(fabric) !== 'all') {
    conditions.push('LOWER(p.fabric) = LOWER(?)');
    params.push(String(fabric));
  }
  if (color && String(color) !== 'all') {
    conditions.push('LOWER(p.color) = LOWER(?)');
    params.push(String(color));
  }
  if (occasion && String(occasion) !== 'all') {
    conditions.push('LOWER(p.occasion) LIKE LOWER(?)');
    params.push(`%${String(occasion)}%`);
  }
  if (minPrice !== undefined && minPrice !== '') {
    conditions.push('p.price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    conditions.push('p.price <= ?');
    params.push(Number(maxPrice));
  }
  if (isNewArrival === 'true') {
    conditions.push('p.is_new_arrival = 1');
  }
  if (isBestSeller === 'true') {
    conditions.push('p.is_best_seller = 1');
  }

  let orderBy = 'p.created_at DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'popularity') orderBy = 'p.popularity DESC, p.id DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${whereClause}
    ORDER BY ${orderBy}
  `;

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  res.json({ products: rows.map(parseProduct) });
});

router.get('/products/:slugOrId', (req, res) => {
  const param = req.params.slugOrId;
  const isNumeric = /^\d+$/.test(param);
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'}`
    )
    .get(isNumeric ? Number(param) : param) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Saree not found.' });
    return;
  }

  const product = parseProduct(row);

  const relatedRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id != ? AND (p.category_id = ? OR p.fabric = ?)
       ORDER BY p.popularity DESC
       LIMIT 4`
    )
    .all(Number(row.id), Number(row.category_id || 0), String(row.fabric)) as Record<string, unknown>[];

  res.json({
    product,
    related: relatedRows.map(parseProduct),
  });
});

export default router;
