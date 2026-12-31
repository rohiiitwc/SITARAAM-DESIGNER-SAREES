import crypto from 'node:crypto';

/**
 * SMEPay V2 API client (https://www.smepay.io/apidocs).
 * Uses Wizard Checkout APIs (/api/wiz/external/*) and DQR status API (/api/external/qr/status).
 */

interface CachedToken {
  token: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

export function getSmepayConfig() {
  const clientId = (process.env.SMEPAY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.SMEPAY_CLIENT_SECRET || '').trim();
  const envMode = (process.env.SMEPAY_ENV || 'production').trim().toLowerCase();
  const defaultBase = envMode === 'test' || envMode === 'staging' ? 'https://staging.smepay.in' : 'https://extranet.smepay.in';
  const baseUrl = (process.env.SMEPAY_BASE_URL || defaultBase).trim().replace(/\/+$/, '');
  const webhookSecret = (process.env.SMEPAY_WEBHOOK_SECRET || '').trim();
  return {
    clientId,
    clientSecret,
    baseUrl,
    envMode,
    webhookSecret,
    enabled: Boolean(clientId && clientSecret),
  };
}

export function normalizeIndianMobile(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

/**
 * Authenticates with SMEPay V2 Wizard API and caches the short-lived Bearer token.
 */
export async function getSmepayAccessToken(): Promise<string> {
  const { clientId, clientSecret, baseUrl, enabled } = getSmepayConfig();
  if (!enabled) {
    throw new Error('SMEPay API credentials (SMEPAY_CLIENT_ID / SMEPAY_CLIENT_SECRET) are not configured on the server.');
  }

  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const res = await fetch(`${baseUrl}/api/wiz/external/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    message?: string;
    error?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(data.message || data.error || `SMEPay authentication failed (${res.status}).`);
  }

  const ttlSeconds = Math.max(60, Number(data.expires_in || 600) - 60);
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + ttlSeconds * 1000,
  };
  return data.access_token;
}

export interface SmepayCreateOrderResponse {
  status: boolean;
  order_id: string;
  order_slug: string;
  payment_status: string;
  payment_url?: string;
  ref_id: string;
  amount: number;
  callback_url?: string;
  message?: string;
}

/**
 * Creates a unique SMEPay Wizard payment order for a single checkout attempt.
 */
export async function createSmepayOrder(params: {
  amount: number;
  orderId: string;
  callbackUrl: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}): Promise<SmepayCreateOrderResponse> {
  const { clientId, baseUrl } = getSmepayConfig();
  const token = await getSmepayAccessToken();

  const res = await fetch(`${baseUrl}/api/wiz/external/order/create`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      amount: String(params.amount),
      order_id: params.orderId,
      callback_url: params.callbackUrl,
      customer_details: {
        email: params.customerEmail,
        mobile: normalizeIndianMobile(params.customerPhone),
        name: params.customerName,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as SmepayCreateOrderResponse & { error?: string };
  if (!res.ok || !data.status || !data.order_slug) {
    throw new Error(data.message || data.error || `SMEPay order creation failed (${res.status}).`);
  }

  return data;
}

export interface SmepayValidateResponse {
  status: boolean;
  valid: boolean;
  payment_status: string;
  message?: string;
}

/**
 * Authoritatively validates a Wizard order against SMEPay's backend.
 */
export async function validateSmepayOrder(params: {
  amount: number;
  slug: string;
}): Promise<SmepayValidateResponse> {
  const { clientId, baseUrl } = getSmepayConfig();
  const token = await getSmepayAccessToken();

  const res = await fetch(`${baseUrl}/api/wiz/external/order/validate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      amount: params.amount,
      slug: params.slug,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as SmepayValidateResponse;
  if (!res.ok) {
    throw new Error(data.message || `SMEPay validate failed (${res.status}).`);
  }
  return data;
}

export interface SmepayStatusResponse {
  status: boolean;
  order_id?: string;
  payment_status?: string;
  amount?: number | string;
  provider?: string;
  created_at?: number | string;
  processed_at?: number | string;
  message?: string;
}

/**
 * Queries SMEPay's official status API (/api/external/qr/status).
 */
export async function checkSmepayOrderStatus(params: {
  slug: string;
  refId: string;
}): Promise<SmepayStatusResponse> {
  const { clientId, baseUrl } = getSmepayConfig();
  const res = await fetch(`${baseUrl}/api/external/qr/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      slug: params.slug,
      ref_id: params.refId,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as SmepayStatusResponse;
  if (!res.ok) {
    throw new Error(data.message || `SMEPay status check failed (${res.status}).`);
  }
  return data;
}

/**
 * Verifies HMAC-SHA256 webhook signature when SMEPAY_WEBHOOK_SECRET is configured.
 * Uses constant-time comparison to prevent timing attacks.
 */
export function verifySmepayWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  const { webhookSecret } = getSmepayConfig();
  if (!webhookSecret) {
    // When no webhook secret is configured, callers still verify authoritatively via validateSmepayOrder()
    return true;
  }
  if (!signatureHeader) return false;

  const provided = signatureHeader.trim().replace(/^sha256=/i, '');
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  const bufA = Buffer.from(provided, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
