import crypto from 'node:crypto';
import { CRYPTO_METHODS, PRODUCT_MAP } from '../../src/lib/catalog.js';
import { getOrdersCollection, isMongoConfigured } from '../../src/lib/db.js';
import { sendOrderCreatedEmail } from '../../src/lib/email.js';
import { createNowPayment, isNowPaymentsConfigured } from '../../src/lib/nowpayments.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function generateOrderId() {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LX-${token}`;
}

function getBaseUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'luxoramarket.lol';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const email = String(body.email || '').trim().toLowerCase();
  const discordTarget = String(body.discord || '').trim().slice(0, 140);
  const paymentMethodId = String(body.paymentMethod || '').trim().toLowerCase();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address for delivery and receipts.' });
  }

  const method = CRYPTO_METHODS.get(paymentMethodId);
  if (!method) {
    return res.status(400).json({
      error: 'Selected payment method is currently unavailable. Please choose a NOWPayments crypto option.'
    });
  }

  if (!rawItems.length) {
    return res.status(400).json({ error: 'Your checkout cart is empty.' });
  }

  const items = [];
  for (const entry of rawItems) {
    const product = PRODUCT_MAP.get(String(entry?.id || ''));
    if (!product) {
      return res.status(400).json({ error: `Unknown product: ${String(entry?.id || '')}` });
    }
    const quantity = Math.min(20, Math.max(1, Number.parseInt(entry?.quantity, 10) || 1));
    items.push({
      id: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity,
      lineTotal: Number((product.price * quantity).toFixed(2))
    });
  }

  const totalUsd = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const orderId = generateOrderId();
  const baseUrl = getBaseUrl(req);
  const now = new Date();

  let status = 'awaiting_payment';
  let payment = null;
  let notice = null;

  if (totalUsd <= 0) {
    status = 'placeholder_price';
    notice = 'Product prices are currently set to $0.00 placeholder. Set live USD prices in api/_lib/catalog.js to generate a live NOWPayments crypto invoice.';
  } else if (!isNowPaymentsConfigured()) {
    return res.status(503).json({
      error: 'NOWPayments API key is not configured yet in Vercel environment variables.'
    });
  } else {
    try {
      const description = items.map(i => `${i.name} x${i.quantity}`).join(', ');
      payment = await createNowPayment({
        orderId,
        priceUsd: totalUsd,
        payCurrency: method.payCurrency,
        mode: method.mode,
        description,
        ipnCallbackUrl: `${baseUrl}/api/webhooks/nowpayments`,
        successUrl: `${baseUrl}/checkout?order=${encodeURIComponent(orderId)}&state=paid`,
        cancelUrl: `${baseUrl}/checkout?order=${encodeURIComponent(orderId)}&state=cancelled`
      });
      status = payment.paymentStatus || 'waiting';
    } catch (error) {
      return res.status(error?.statusCode || 502).json({
        error: error?.message || 'Unable to create NOWPayments transaction.'
      });
    }
  }

  const orderDoc = {
    orderId,
    email,
    discordTarget,
    items,
    totalUsd,
    currency: 'USD',
    paymentGateway: 'nowpayments',
    paymentMethodId: method.id,
    paymentMethodName: `${method.name} (${method.ticker})`,
    payment,
    status,
    confirmationEmailSent: false,
    createdAt: now,
    updatedAt: now
  };

  let persisted = false;
  if (isMongoConfigured()) {
    try {
      const orders = await getOrdersCollection();
      await orders.insertOne(orderDoc);
      persisted = true;
    } catch (error) {
      return res.status(500).json({ error: `Database error: ${error?.message || 'unable to save order'}` });
    }
  }

  let emailResult = { sent: false };
  try {
    emailResult = await sendOrderCreatedEmail(orderDoc);
  } catch (error) {
    emailResult = { sent: false, error: error?.message || 'Resend error' };
  }

  return res.status(200).json({
    orderId,
    status,
    totalUsd,
    items,
    paymentMethodName: orderDoc.paymentMethodName,
    payment,
    persisted,
    emailSent: Boolean(emailResult.sent),
    ...(notice ? { notice } : {})
  });
}
