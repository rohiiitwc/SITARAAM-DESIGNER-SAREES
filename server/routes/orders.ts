import { Router, type Request } from 'express';
import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { db } from '../db.js';
import { optionalAuth, requireAuth, type AuthRequest } from '../auth.js';
import {
  checkSmepayOrderStatus,
  createSmepayOrder,
  getSmepayConfig,
  validateSmepayOrder,
  verifySmepayWebhookSignature,
} from '../smepay.js';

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
  const smepay = getSmepayConfig();
  res.json({
    smepayEnabled: smepay.enabled,
    smepayEnv: smepay.envMode,
    razorpayEnabled: Boolean(keyId && hasSecret),
    razorpayKeyId: keyId || null,
    codEnabled: getSetting('cod_enabled', 'true') === 'true',
    freeShippingThreshold: Number(getSetting('free_shipping_threshold', '2999')),
    deliveryCharge: Number(getSetting('delivery_charge', '149')),
  });
});

interface OrderRow {
  id: number;
  order_number: string;
  total_amount: number;
  payment_status: string;
  order_status: string;
  smepay_order_id: string | null;
  smepay_slug: string | null;
  smepay_payment_url: string | null;
  smepay_transaction_id: string | null;
  inventory_deducted: number;
}

/**
 * Atomically marks an SMEPay order as PAID & CONFIRMED and deducts inventory exactly once.
 */
function confirmSmepayPaidOrder(orderId: number, transactionId?: string | null): boolean {
  db.exec('BEGIN IMMEDIATE');
  try {
    const claim = db
      .prepare(
        `UPDATE orders
         SET payment_status = 'paid',
             order_status = 'confirmed',
             inventory_deducted = 1,
             smepay_transaction_id = COALESCE(?, smepay_transaction_id),
             razorpay_payment_id = COALESCE(?, razorpay_payment_id),
             updated_at = datetime('now')
         WHERE id = ? AND inventory_deducted = 0`
      )
      .run(transactionId || null, transactionId || null, orderId);

    if (claim.changes === 0) {
      db.exec('ROLLBACK');
      return false;
    }

    const items = db
      .prepare('SELECT product_id, product_name, quantity FROM order_items WHERE order_id = ?')
      .all(orderId) as Array<{ product_id: number | null; product_name: string; quantity: number }>;

    const updateStock = db.prepare(
      'UPDATE products SET stock = MAX(0, stock - ?), popularity = popularity + ? WHERE id = ?'
    );
    for (const item of items) {
      if (item.product_id) {
        updateStock.run(item.quantity, item.quantity, item.product_id);
      }
    }

    db.exec('COMMIT');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/**
 * Authoritatively checks SMEPay's V2 validate/status APIs for a pending SMEPay order.
 */
async function syncSmepayOrderWithGateway(order: OrderRow, incomingTxnId?: string | null): Promise<string> {
  if (order.payment_status === 'paid' && order.inventory_deducted === 1) {
    return 'SUCCESS';
  }
  if (!order.smepay_slug) {
    return order.payment_status.toUpperCase();
  }

  let authoritativeStatus = 'PENDING';
  let authoritativeAmount: number | undefined;
  let validFlag = false;

  try {
    const validation = await validateSmepayOrder({
      amount: order.total_amount,
      slug: order.smepay_slug,
    });
    if (validation.payment_status) {
      authoritativeStatus = String(validation.payment_status).toUpperCase();
    }
    validFlag = Boolean(validation.valid);
  } catch {
    // Fallback to status polling endpoint if validate endpoint is unavailable
  }

  try {
    const statusRes = await checkSmepayOrderStatus({
      slug: order.smepay_slug,
      refId: order.order_number,
    });
    if (statusRes.payment_status) {
      authoritativeStatus = String(statusRes.payment_status).toUpperCase();
    }
    if (statusRes.amount !== undefined) {
      authoritativeAmount = Number(statusRes.amount);
    }
  } catch {
    // Ignore if validate already succeeded
  }

  if (
    authoritativeAmount !== undefined &&
    Number.isFinite(authoritativeAmount) &&
    Math.abs(authoritativeAmount - order.total_amount) > 0.01
  ) {
    return 'AMOUNT_MISMATCH';
  }

  if (authoritativeStatus === 'SUCCESS' || (validFlag && authoritativeStatus === 'PAID')) {
    confirmSmepayPaidOrder(order.id, incomingTxnId || order.smepay_transaction_id || order.smepay_order_id);
    return 'SUCCESS';
  }

  if (authoritativeStatus === 'FAILED' || authoritativeStatus === 'EXPIRED') {
    db.prepare(
      "UPDATE orders SET payment_status = 'failed', updated_at = datetime('now') WHERE id = ? AND payment_status = 'pending'"
    ).run(order.id);
  }

  return authoritativeStatus;
}

/**
 * Step 3-8: Create a unique internal order & dynamically generate an SMEPay V2 payment order.
 */
router.post('/create-smepay-order', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const smepay = getSmepayConfig();
    if (!smepay.enabled) {
      res.status(503).json({
        error:
          'SMEPay API credentials (SMEPAY_CLIENT_ID and SMEPAY_CLIENT_SECRET) are not configured on the server. Add them to .env to enable automatic SMEPay checkout.',
      });
      return;
    }

    const { items, customerName, customerEmail, customerPhone, shippingAddress, city, state, pincode } =
      req.body ?? {};

    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city || !state || !pincode) {
      res.status(400).json({ error: 'Please complete all shipping and contact details before paying.' });
      return;
    }
    if (!/^\d{6}$/.test(String(pincode).trim())) {
      res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }

    const { resolvedItems, subtotal, deliveryCharge, totalAmount } = computeCartTotals(items);
    const uniqueSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderNumber = `STRM-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}-${uniqueSuffix}`;

    db.exec('BEGIN');
    let orderId = 0;
    try {
      const orderResult = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address, city, state, pincode, subtotal, discount_amount,
            delivery_charge, total_amount, payment_method, payment_status,
            order_status, delivery_status, inventory_deducted
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'SMEPAY', 'pending', 'placed', 'processing', 0)`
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
          totalAmount
        );

      orderId = Number(orderResult.lastInsertRowid);
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity) VALUES (?, ?, ?, ?, ?, ?)'
      );
      for (const item of resolvedItems) {
        insertItem.run(orderId, item.productId, item.name, item.image, item.price, item.quantity);
      }
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    const publicOrigin =
      (process.env.PUBLIC_APP_URL || '').trim().replace(/\/+$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const callbackUrl = `${publicOrigin}/api/orders/smepay-webhook`;

    try {
      const smepayRes = await createSmepayOrder({
        amount: totalAmount,
        orderId: orderNumber,
        callbackUrl,
        customerName: String(customerName).trim(),
        customerEmail: String(customerEmail).trim().toLowerCase(),
        customerPhone: String(customerPhone).trim(),
      });

      db.prepare(
        `UPDATE orders
         SET smepay_order_id = ?, smepay_slug = ?, smepay_payment_url = ?, razorpay_order_id = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(smepayRes.order_id, smepayRes.order_slug, smepayRes.payment_url || null, smepayRes.order_id, orderId);

      res.status(201).json({
        orderNumber,
        totalAmount,
        currency: 'INR',
        orderSlug: smepayRes.order_slug,
        paymentUrl: smepayRes.payment_url || null,
        smepayOrderId: smepayRes.order_id,
      });
    } catch (gwErr) {
      db.prepare("UPDATE orders SET payment_status = 'failed', updated_at = datetime('now') WHERE id = ?").run(orderId);
      throw gwErr;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create SMEPay payment order.';
    res.status(400).json({ error: message });
  }
});

/**
 * Step 11-16: SMEPay V2 Server-to-Server Webhook Handler.
 * Verifies signature, enforces idempotency, authoritatively validates with SMEPay API,
 * confirms order as PAID, and deducts inventory exactly once.
 */
router.post('/smepay-webhook', async (req, res) => {
  try {
    const rawBody = (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body ?? {});
    const signatureHeader =
      (req.headers['x-smepay-signature'] as string | undefined) ||
      (req.headers['x-webhook-signature'] as string | undefined);

    if (!verifySmepayWebhookSignature(rawBody, signatureHeader)) {
      res.status(401).json({ error: 'Invalid SMEPay webhook signature.' });
      return;
    }

    const payload = (req.body ?? {}) as {
      ref_id?: string;
      order_id?: string;
      transaction_id?: string;
      status?: string;
      amount?: string | number;
    };

    const refId = String(payload.ref_id || payload.order_id || '').trim();
    const webhookStatus = String(payload.status || '').trim().toUpperCase();
    const transactionId = payload.transaction_id ? String(payload.transaction_id).trim() : null;

    if (!refId || !webhookStatus) {
      res.status(400).json({ error: 'Missing ref_id or status in SMEPay webhook payload.' });
      return;
    }

    const eventKey = `${refId}:${webhookStatus}:${transactionId || 'none'}`;
    const existingEvent = db
      .prepare('SELECT id FROM smepay_webhook_events WHERE event_key = ?')
      .get(eventKey);

    if (existingEvent) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    const order = db
      .prepare('SELECT * FROM orders WHERE order_number = ?')
      .get(refId) as OrderRow | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order reference not found.' });
      return;
    }

    if (payload.amount !== undefined && Math.abs(Number(payload.amount) - order.total_amount) > 0.01) {
      res.status(400).json({ error: 'Webhook amount mismatch.' });
      return;
    }

    db.prepare(
      'INSERT OR IGNORE INTO smepay_webhook_events (event_key, ref_id, transaction_id, status, payload) VALUES (?, ?, ?, ?, ?)'
    ).run(eventKey, refId, transactionId, webhookStatus, rawBody);

    const syncedStatus = await syncSmepayOrderWithGateway(order, transactionId);

    res.status(200).json({
      received: true,
      orderNumber: order.order_number,
      status: syncedStatus,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook processing error.';
    res.status(500).json({ error: message });
  }
});

/**
 * Authoritative status polling endpoint for Checkout UI after SMEPay widget / hosted redirect.
 */
router.get('/smepay-status/:orderNumber', async (req, res) => {
  try {
    const orderNumber = String(req.params.orderNumber).trim().toUpperCase();
    const order = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?')
      .get(orderNumber) as OrderRow | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const smepayStatus = await syncSmepayOrderWithGateway(order);
    const updated = db
      .prepare('SELECT order_number, payment_status, order_status, total_amount FROM orders WHERE id = ?')
      .get(order.id) as { order_number: string; payment_status: string; order_status: string; total_amount: number };

    res.json({
      orderNumber: updated.order_number,
      paymentStatus: updated.payment_status,
      orderStatus: updated.order_status,
      smepayStatus,
      totalAmount: updated.total_amount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to verify SMEPay payment status.';
    res.status(500).json({ error: message });
  }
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
            order_status, delivery_status, razorpay_order_id, razorpay_payment_id, inventory_deducted
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'placed', 'processing', ?, ?, 1)`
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
