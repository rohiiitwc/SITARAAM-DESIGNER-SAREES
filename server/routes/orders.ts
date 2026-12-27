import { Router } from 'express';
import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { db } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../auth.js';

const router = Router();

function getSetting(key: string, fallback = ''): string {
  const row = db.prepare('SELECT value FROM site_settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : fallback;
}

function getRazorpayInstance(): Razorpay | null {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) return null;
  return new Razorpay({ key_id, key_secret });
}

interface CartItemInput {
  productId: number;
  quantity: number;
}

function computeCartTotals(items: CartItemInput[]) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your shopping bag is empty.');
  }

  let subtotal = 0;
  const resolvedItems: Array<{
    productId: number;
    name: string;
    image: string;
    price: number;
    quantity: number;
  }> = [];

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity)));
    const product = db.prepare('SELECT id, name, price, stock, images FROM products WHERE id = ?').get(Number(item.productId)) as
      | { id: number; name: string; price: number; stock: number; images: string }
      | undefined;

    if (!product) {
      throw new Error(`Product ID ${item.productId} is no longer available.`);
    }
    if (product.stock < qty) {
      throw new Error(`Insufficient stock for "${product.name}". Only ${product.stock} left.`);
    }
    const imgs = JSON.parse(product.images) as string[];
    subtotal += product.price * qty;
    resolvedItems.push({
      productId: product.id,
      name: product.name,
      image: imgs[0] || '/images/saree-kanjivaram-maroon.jpg',
      price: product.price,
      quantity: qty,
    });
  }

  const threshold = Number(getSetting('free_shipping_threshold', '2999'));
  const baseDelivery = Number(getSetting('delivery_charge', '149'));
  const deliveryCharge = subtotal >= threshold ? 0 : baseDelivery;
  const totalAmount = subtotal + deliveryCharge;

  return { resolvedItems, subtotal, deliveryCharge, totalAmount };
}

router.get('/payment-config', (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const hasSecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  res.json({
    razorpayEnabled: Boolean(keyId && hasSecret),
    razorpayKeyId: keyId || null,
    codEnabled: getSetting('cod_enabled', 'true') === 'true',
    freeShippingThreshold: Number(getSetting('free_shipping_threshold', '2999')),
    deliveryCharge: Number(getSetting('delivery_charge', '149')),
  });
});

router.post('/create-razorpay-order', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const razorpay = getRazorpayInstance();
    if (!razorpay) {
      res.status(503).json({
        error:
          'Razorpay Test Mode keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. Add them to .env to accept UPI/Card/NetBanking payments, or choose Cash on Delivery if enabled.',
      });
      return;
    }

    const { items } = req.body ?? {};
    const { totalAmount } = computeCartTotals(items);
    const receipt = `STRM-${Date.now()}`;
    const order = await razorpay.orders.create({
      amount: totalAmount * 100, // paise
      currency: 'INR',
      receipt,
    });

    res.json({
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to initiate Razorpay payment.';
    res.status(400).json({ error: message });
  }
});

router.post('/place-order', optionalAuth, (req: AuthRequest, res) => {
  try {
    const {
      items,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      pincode,
      paymentMethod,
      upiTransactionId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body ?? {};

    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city || !state || !pincode) {
      res.status(400).json({ error: 'Please complete all shipping and contact details.' });
      return;
    }

    if (!/^\d{6}$/.test(String(pincode).trim())) {
      res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }

    const { resolvedItems, subtotal, deliveryCharge, totalAmount } = computeCartTotals(items);

    let paymentStatus: 'pending' | 'paid' = 'pending';
    const method = String(paymentMethod || '').toUpperCase();

    if (method === 'COD') {
      if (getSetting('cod_enabled', 'true') !== 'true') {
        res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
        return;
      }
      paymentStatus = 'pending';
    } else if (method === 'UPI' && upiTransactionId) {
      const cleanUtr = String(upiTransactionId).trim();
      if (cleanUtr.length < 8) {
        res.status(400).json({ error: 'Please enter a valid UPI Transaction / UTR Reference ID (at least 8 characters).' });
        return;
      }
      paymentStatus = 'pending';
    } else if (method === 'RAZORPAY' || method === 'UPI' || method === 'CARD' || method === 'NETBANKING') {
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keySecret) {
        res.status(503).json({ error: 'Razorpay verification is unavailable because RAZORPAY_KEY_SECRET is not set.' });
        return;
      }
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400).json({ error: 'Missing Razorpay payment verification signature.' });
        return;
      }
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      if (expectedSignature !== razorpaySignature) {
        res.status(400).json({ error: 'Payment signature verification failed. Order was not confirmed.' });
        return;
      }
      paymentStatus = 'paid';
    } else {
      res.status(400).json({ error: 'Invalid payment method selected.' });
      return;
    }

    const orderNumber = `STRM-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

    db.exec('BEGIN');
    try {
      const orderResult = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address, city, state, pincode, subtotal, discount_amount,
            delivery_charge, total_amount, payment_method, payment_status,
            order_status, delivery_status, razorpay_order_id, razorpay_payment_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'placed', 'processing', ?, ?)`
        )
        .run(
          orderNumber,
          req.user?.userId ?? null,
          String(customerName).trim(),
          String(customerEmail).trim().toLowerCase(),
          String(customerPhone).trim(),
          String(shippingAddress).trim(),
          String(city).trim(),
          String(state).trim(),
          String(pincode).trim(),
          subtotal,
          deliveryCharge,
          totalAmount,
          method,
          paymentStatus,
          razorpayOrderId || null,
          razorpayPaymentId || (upiTransactionId ? `UPI-UTR:${String(upiTransactionId).trim()}` : null)
        );

      const orderId = Number(orderResult.lastInsertRowid);
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const updateStock = db.prepare(
        'UPDATE products SET stock = stock - ?, popularity = popularity + ? WHERE id = ? AND stock >= ?'
      );

      for (const item of resolvedItems) {
        insertItem.run(orderId, item.productId, item.name, item.image, item.price, item.quantity);
        const stockRes = updateStock.run(item.quantity, item.quantity, item.productId, item.quantity);
        if (stockRes.changes === 0) {
          throw new Error(`Stock changed while placing order for ${item.name}.`);
        }
      }

      db.exec('COMMIT');

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

      res.status(201).json({ order, items: orderItems });
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to place order.';
    res.status(400).json({ error: message });
  }
});

router.get('/my', requireAuth, (req: AuthRequest, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({
    ...o,
    items: getItems.all(Number(o.id)),
  }));

  res.json({ orders: enriched });
});

router.get('/track/:orderNumber', (req, res) => {
  const orderNumber = String(req.params.orderNumber).trim().toUpperCase();
  const order = db
    .prepare(
      'SELECT id, order_number, customer_name, city, state, total_amount, payment_method, payment_status, order_status, delivery_status, tracking_number, created_at, updated_at FROM orders WHERE UPPER(order_number) = ?'
    )
    .get(orderNumber) as Record<string, unknown> | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order number not found.' });
    return;
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(Number(order.id));
  res.json({ order: { ...order, items } });
});

export default router;
