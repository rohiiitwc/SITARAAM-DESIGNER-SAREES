import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const dataDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'sitaraam-data')
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'sitaraam.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address_line TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      image_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      description TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER,
      discount_percent INTEGER DEFAULT 0,
      fabric TEXT NOT NULL,
      saree_length TEXT NOT NULL DEFAULT '5.5 meters',
      blouse_details TEXT NOT NULL DEFAULT '0.8 meters unstitched matching silk blouse piece',
      color TEXT NOT NULL,
      occasion TEXT NOT NULL,
      care_instructions TEXT NOT NULL DEFAULT 'Dry clean only. Store in a breathable muslin cloth.',
      stock INTEGER NOT NULL DEFAULT 10,
      images TEXT NOT NULL,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      popularity INTEGER NOT NULL DEFAULT 0,
      offers TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      delivery_charge INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'failed', 'refunded')),
      order_status TEXT NOT NULL DEFAULT 'placed' CHECK(order_status IN ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
      delivery_status TEXT NOT NULL DEFAULT 'processing',
      tracking_number TEXT,
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      smepay_order_id TEXT,
      smepay_slug TEXT,
      smepay_payment_url TEXT,
      smepay_transaction_id TEXT,
      inventory_deducted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS smepay_webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_key TEXT NOT NULL UNIQUE,
      ref_id TEXT NOT NULL,
      transaction_id TEXT,
      status TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      price INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      location TEXT NOT NULL,
      saree_purchased TEXT NOT NULL,
      quote TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Ensure SMEPay columns exist on pre-existing orders tables
  const orderCols = (db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>).map((c) => c.name);
  const migrations: Array<[string, string]> = [
    ['smepay_order_id', 'TEXT'],
    ['smepay_slug', 'TEXT'],
    ['smepay_payment_url', 'TEXT'],
    ['smepay_transaction_id', 'TEXT'],
    ['inventory_deducted', 'INTEGER NOT NULL DEFAULT 0'],
  ];
  for (const [col, def] of migrations) {
    if (!orderCols.includes(col)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${col} ${def}`);
    }
  }

  seedInitialData();
}

function seedInitialData() {
  // Seed admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@sitaraamsarees.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Sitaraam@2026';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const hash = bcrypt.hashSync(adminPassword, 10);
    db.prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    ).run('Sitaraam Administrator', adminEmail, '+91 00000 00000', hash, 'admin');
  }

  // Seed 10 Saree-only categories
  const categoryCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (categoryCount === 0) {
    const categories = [
      {
        name: 'Kanjivaram Silk Sarees',
        slug: 'kanjivaram-silk-sarees',
        description: 'Rich mulberry silk drapes with classic temple borders and luminous zari.',
        image_url: '/images/saree-kanjivaram-maroon.jpg',
        display_order: 1,
      },
      {
        name: 'Banarasi Silk Sarees',
        slug: 'banarasi-silk-sarees',
        description: 'Ornate brocade weaves with floral motifs and regal zari pallus.',
        image_url: '/images/saree-banarasi-burgundy.jpg',
        display_order: 2,
      },
      {
        name: 'Pattu Sarees',
        slug: 'pattu-sarees',
        description: 'Auspicious traditional pattu weaves crafted for weddings and sacred ceremonies.',
        image_url: '/images/saree-pattu-green.jpg',
        display_order: 3,
      },
      {
        name: 'Cotton Sarees',
        slug: 'cotton-sarees',
        description: 'Breathable handloom cotton sarees with understated elegance for every day.',
        image_url: '/images/saree-cotton-rust.jpg',
        display_order: 4,
      },
      {
        name: 'Soft Silk Sarees',
        slug: 'soft-silk-sarees',
        description: 'Feather-light silk drapes offering effortless grace from morning to evening.',
        image_url: '/images/saree-softsilk-ivory.jpg',
        display_order: 5,
      },
      {
        name: 'Designer Sarees',
        slug: 'designer-sarees',
        description: 'Curated contemporary-traditional saree silhouettes with signature detailing.',
        image_url: '/images/saree-festive-gold.jpg',
        display_order: 6,
      },
      {
        name: 'Wedding Sarees',
        slug: 'wedding-sarees',
        description: 'Heirloom-inspired drapes in auspicious maroons, golds, and emerald greens.',
        image_url: '/images/saree-wedding-bridal.jpg',
        display_order: 7,
      },
      {
        name: 'Festive Wear',
        slug: 'festive-wear',
        description: 'Luminous sarees curated for Diwali, Pongal, Navratri, and family celebrations.',
        image_url: '/images/saree-festive-peacock.jpg',
        display_order: 8,
      },
      {
        name: 'Party Wear Sarees',
        slug: 'party-wear-sarees',
        description: 'Refined evening sarees with delicate shimmer borders and graceful flow.',
        image_url: '/images/saree-party-wine.jpg',
        display_order: 9,
      },
      {
        name: 'Traditional Sarees',
        slug: 'traditional-sarees',
        description: 'Timeless regional weaves celebrating pure Indian cultural heritage.',
        image_url: '/images/saree-traditional-kasavu.jpg',
        display_order: 10,
      },
    ];
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, image_url, display_order) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of categories) {
      insertCat.run(c.name, c.slug, c.description, c.image_url, c.display_order);
    }
  } else {
    const categoryImageUpdates: Array<[string, string, string]> = [
      ['wedding-sarees', '/images/saree-kanjivaram-maroon.jpg', '/images/saree-wedding-bridal.jpg'],
      ['festive-wear', '/images/saree-festive-gold.jpg', '/images/saree-festive-peacock.jpg'],
      ['party-wear-sarees', '/images/saree-banarasi-burgundy.jpg', '/images/saree-party-wine.jpg'],
      ['traditional-sarees', '/images/saree-pattu-green.jpg', '/images/saree-traditional-kasavu.jpg'],
    ];
    const updateCatImg = db.prepare('UPDATE categories SET image_url = ? WHERE slug = ? AND image_url = ?');
    for (const [slug, oldUrl, newUrl] of categoryImageUpdates) {
      updateCatImg.run(newUrl, slug, oldUrl);
    }
  }

  // Seed initial saree products
  const productCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (productCount === 0) {
    const getCatId = (slug: string) =>
      (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug) as { id: number } | undefined)?.id ?? null;

    const products = [
      {
        name: 'Royal Kanjivaram Silk Saree',
        slug: 'royal-kanjivaram-silk-saree',
        category_id: getCatId('kanjivaram-silk-sarees'),
        description:
          'A regal deep maroon Kanjivaram-inspired silk saree featuring classic antique gold zari temple borders and a richly woven pallu. Designed for weddings, muhurthams, and cherished family celebrations.',
        price: 8999,
        original_price: 10999,
        discount_percent: 18,
        fabric: 'Silk',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters matching deep maroon silk blouse piece with zari border',
        color: 'Deep Maroon',
        occasion: 'Wedding & Bridal',
        care_instructions: 'Dry clean only. Store folded in a soft muslin cloth away from direct sunlight.',
        stock: 12,
        images: JSON.stringify(['/images/saree-kanjivaram-maroon.jpg', '/images/hero-saree.jpg']),
        is_new_arrival: 1,
        is_best_seller: 1,
        popularity: 98,
        offers: 'Complimentary festive gift wrapping • Free shipping above ₹2,999',
      },
      {
        name: 'Traditional Banarasi Saree',
        slug: 'traditional-banarasi-saree',
        category_id: getCatId('banarasi-silk-sarees'),
        description:
          'An exquisite royal burgundy Banarasi-style silk saree adorned with intricate antique gold floral jaal motifs and a statement zari border. Effortlessly drapes with timeless North Indian grandeur.',
        price: 6499,
        original_price: 7999,
        discount_percent: 19,
        fabric: 'Banarasi Silk',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters royal burgundy silk blouse piece with woven zari sleeve border',
        color: 'Royal Burgundy',
        occasion: 'Festive & Reception',
        care_instructions: 'Dry clean only. Avoid spraying perfume directly on zari work.',
        stock: 15,
        images: JSON.stringify(['/images/saree-banarasi-burgundy.jpg', '/images/saree-kanjivaram-maroon.jpg']),
        is_new_arrival: 1,
        is_best_seller: 1,
        popularity: 95,
        offers: 'Complimentary festive gift wrapping • Free shipping above ₹2,999',
      },
      {
        name: 'Bridal Pattu Saree',
        slug: 'bridal-pattu-saree',
        category_id: getCatId('pattu-sarees'),
        description:
          'An auspicious deep forest green Bridal Pattu saree paired with a rich maroon contrast pallu and antique gold zari border. Crafted to shine under traditional mandap lighting.',
        price: 12999,
        original_price: 14999,
        discount_percent: 13,
        fabric: 'Pattu Silk',
        saree_length: '5.5 meters (plus 0.9m contrast blouse)',
        blouse_details: '0.9 meters contrast deep maroon pattu blouse piece with heavy zari border',
        color: 'Deep Green',
        occasion: 'Bridal & Wedding',
        care_instructions: 'Dry clean only. Refold periodically to preserve zari sheen.',
        stock: 8,
        images: JSON.stringify(['/images/saree-pattu-green.jpg', '/images/hero-saree.jpg']),
        is_new_arrival: 1,
        is_best_seller: 1,
        popularity: 99,
        offers: 'Complimentary bridal saree storage bag • Free insured shipping',
      },
      {
        name: 'Elegant Soft Silk Saree',
        slug: 'elegant-soft-silk-saree',
        category_id: getCatId('soft-silk-sarees'),
        description:
          'A graceful warm ivory soft silk saree finished with delicate antique gold zari edging and subtle woven buttas. Lightweight, luminous, and ideal for daytime ceremonies.',
        price: 3999,
        original_price: 4999,
        discount_percent: 20,
        fabric: 'Soft Silk',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters ivory soft silk blouse piece with gold zari border',
        color: 'Ivory Cream',
        occasion: 'Puja & Daytime Festive',
        care_instructions: 'Dry clean recommended. Steam iron on low heat from reverse side.',
        stock: 20,
        images: JSON.stringify(['/images/saree-softsilk-ivory.jpg', '/images/saree-festive-gold.jpg']),
        is_new_arrival: 1,
        is_best_seller: 1,
        popularity: 92,
        offers: 'Free shipping above ₹2,999',
      },
      {
        name: 'Designer Festive Saree',
        slug: 'designer-festive-saree',
        category_id: getCatId('festive-wear'),
        description:
          'A radiant antique gold and mustard bronze designer festive saree woven with shimmering zari borders and refined motifs for celebratory evenings.',
        price: 5499,
        original_price: 6799,
        discount_percent: 19,
        fabric: 'Silk Blend',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters antique gold textured blouse piece',
        color: 'Antique Gold',
        occasion: 'Festive & Party',
        care_instructions: 'Dry clean only.',
        stock: 14,
        images: JSON.stringify(['/images/saree-festive-gold.jpg', '/images/saree-softsilk-ivory.jpg']),
        is_new_arrival: 1,
        is_best_seller: 0,
        popularity: 88,
        offers: 'Free shipping above ₹2,999',
      },
      {
        name: 'Premium Cotton Saree',
        slug: 'premium-cotton-saree',
        category_id: getCatId('cotton-sarees'),
        description:
          'A breathable terracotta-rust and cream handloom-inspired cotton saree with a crisp woven border. Designed for effortless everyday grace and cultural gatherings.',
        price: 1999,
        original_price: 2499,
        discount_percent: 20,
        fabric: 'Cotton',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters matching cotton blouse piece',
        color: 'Terracotta Rust',
        occasion: 'Everyday Elegance',
        care_instructions: 'Gentle hand wash separately in cold water. Dry in shade.',
        stock: 25,
        images: JSON.stringify(['/images/saree-cotton-rust.jpg', '/images/saree-softsilk-ivory.jpg']),
        is_new_arrival: 1,
        is_best_seller: 1,
        popularity: 90,
        offers: 'Buy 2 Cotton Sarees & get complimentary shipping',
      },
      {
        name: 'Heritage Temple Border Silk Saree',
        slug: 'heritage-temple-border-silk-saree',
        category_id: getCatId('traditional-sarees'),
        description:
          'Inspired by classic South Indian temple architecture, this deep maroon and antique gold saree pairs rich heritage borders with a luminous silk body.',
        price: 9499,
        original_price: 11499,
        discount_percent: 17,
        fabric: 'Silk',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters deep maroon silk blouse piece with temple border',
        color: 'Deep Maroon',
        occasion: 'Wedding & Traditional',
        care_instructions: 'Dry clean only.',
        stock: 9,
        images: JSON.stringify(['/images/hero-saree.jpg', '/images/saree-kanjivaram-maroon.jpg']),
        is_new_arrival: 0,
        is_best_seller: 1,
        popularity: 94,
        offers: 'Complimentary festive gift wrapping • Free shipping',
      },
      {
        name: 'Royal Emerald Zari Patola-Style Saree',
        slug: 'royal-emerald-zari-saree',
        category_id: getCatId('wedding-sarees'),
        description:
          'An heirloom-inspired emerald green wedding saree framed with antique gold zari detailing and a richly patterned pallu.',
        price: 11499,
        original_price: 13499,
        discount_percent: 15,
        fabric: 'Pattu Silk',
        saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
        blouse_details: '0.8 meters emerald green silk blouse piece',
        color: 'Deep Green',
        occasion: 'Wedding & Bridal',
        care_instructions: 'Dry clean only.',
        stock: 7,
        images: JSON.stringify(['/images/saree-pattu-green.jpg', '/images/saree-banarasi-burgundy.jpg']),
        is_new_arrival: 0,
        is_best_seller: 1,
        popularity: 91,
        offers: 'Free insured shipping',
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        name, slug, category_id, description, price, original_price, discount_percent,
        fabric, saree_length, blouse_details, color, occasion, care_instructions,
        stock, images, is_new_arrival, is_best_seller, popularity, offers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of products) {
      insertProd.run(
        p.name,
        p.slug,
        p.category_id,
        p.description,
        p.price,
        p.original_price,
        p.discount_percent,
        p.fabric,
        p.saree_length,
        p.blouse_details,
        p.color,
        p.occasion,
        p.care_instructions,
        p.stock,
        p.images,
        p.is_new_arrival,
        p.is_best_seller,
        p.popularity,
        p.offers
      );
    }
  }

  // Seed demonstration testimonials
  const testCount = (db.prepare('SELECT COUNT(*) as c FROM testimonials').get() as { c: number }).c;
  if (testCount === 0) {
    const insertTest = db.prepare(
      'INSERT INTO testimonials (customer_name, location, saree_purchased, quote, rating, is_demo) VALUES (?, ?, ?, ?, ?, 1)'
    );
    insertTest.run(
      'Ananya Krishnan',
      'Chennai, Tamil Nadu',
      'Royal Kanjivaram Silk Saree',
      'The maroon and antique gold drape felt regal for my sister’s wedding. The zari border and silk finish looked extraordinary in person.',
      5
    );
    insertTest.run(
      'Meera Deshmukh',
      'Pune, Maharashtra',
      'Traditional Banarasi Saree',
      'Ordered the royal burgundy Banarasi saree for Diwali festivities. Packaging was thoughtful and the drape held its pleats effortlessly.',
      5
    );
    insertTest.run(
      'Lakshmi Narayanan',
      'Bengaluru, Karnataka',
      'Bridal Pattu Saree',
      'A wonderful family-owned boutique experience online. The deep green bridal pattu saree exceeded our expectations for the muhurtham.',
      5
    );
  }

  // Seed default site settings
  const defaultSettings: Record<string, string> = {
    announcement_text: 'Celebrate Every Tradition with SITARAAM DESIGNER SAREES',
    announcement_enabled: 'true',
    hero_heading: 'Elegance Woven in Tradition',
    hero_subheading:
      'Discover the timeless beauty of Indian sarees, where every weave tells a story of heritage, grace and craftsmanship.',
    hero_image: '/images/hero-saree.jpg',
    logo_url: '/images/logo-transparent.svg',
    about_heading: 'Where Tradition Meets Timeless Elegance',
    about_description:
      'At SITARAAM DESIGNER SAREES, we celebrate the beauty of Indian traditions through carefully selected sarees that reflect elegance, culture and craftsmanship. Every collection brings together timeless designs and the charm of traditional Indian fashion.',
    about_image: '/images/boutique-story.jpg',
    contact_address: 'KORAMENUGUNTA, TIRUPATI, ANDHRA PRADESH',
    contact_phone: '+91 92999 50265',
    contact_email: 'sitaraamgroups23.co.in@gmail.com',
    whatsapp_number: '+91 86396 76529',
    instagram_url: 'https://instagram.com',
    facebook_url: 'https://facebook.com',
    youtube_url: 'https://youtube.com',
    cod_enabled: 'true',
    free_shipping_threshold: '2999',
    delivery_charge: '149',
  };

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Upgrade legacy placeholder settings if present
  const updatePlaceholder = db.prepare(
    "UPDATE site_settings SET value = ? WHERE key = ? AND (value LIKE '[%' OR value = '910000000000')"
  );
  updatePlaceholder.run(defaultSettings.contact_address, 'contact_address');
  updatePlaceholder.run(defaultSettings.contact_phone, 'contact_phone');
  updatePlaceholder.run(defaultSettings.contact_email, 'contact_email');
  updatePlaceholder.run(defaultSettings.whatsapp_number, 'whatsapp_number');
}
