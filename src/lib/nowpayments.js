import crypto from 'node:crypto';

const NOWPAYMENTS_API = 'https://api.nowpayments.io/v1';

function getApiKey() {
  return process.env.NOWPAYMENTS_API_KEY || '';
}

export function isNowPaymentsConfigured() {
  return Boolean(getApiKey());
}

export async function createNowPayment({
  orderId,
  priceUsd,
  payCurrency,
  mode,
  description,
  ipnCallbackUrl,
  successUrl,
  cancelUrl
}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('NOWPAYMENTS_API_KEY is not configured.');
  }

  const endpoint = mode === 'invoice' ? `${NOWPAYMENTS_API}/invoice` : `${NOWPAYMENTS_API}/payment`;
  const payload =
    mode === 'invoice'
      ? {
          price_amount: Number(priceUsd.toFixed(2)),
          price_currency: 'usd',
          order_id: orderId,
          order_description: description,
          ipn_callback_url: ipnCallbackUrl,
          success_url: successUrl,
          cancel_url: cancelUrl
        }
      : {
          price_amount: Number(priceUsd.toFixed(2)),
          price_currency: 'usd',
          pay_currency: payCurrency,
          order_id: orderId,
          order_description: description,
          ipn_callback_url: ipnCallbackUrl
        };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || `NOWPayments API error (${response.status})`;
    const error = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  if (mode === 'invoice') {
    return {
      mode: 'invoice',
      invoiceId: String(data.id || ''),
      invoiceUrl: data.invoice_url || '',
      paymentStatus: 'waiting'
    };
  }

  return {
    mode: 'direct',
    paymentId: String(data.payment_id || ''),
    paymentStatus: data.payment_status || 'waiting',
    payAddress: data.pay_address || '',
    payAmount: data.pay_amount ?? null,
    payCurrency: (data.pay_currency || payCurrency || '').toUpperCase(),
    network: data.network || '',
    expirationEstimateDate: data.expiration_estimate_date || null
  };
}

export async function getNowPaymentStatus(paymentId) {
  const apiKey = getApiKey();
  if (!apiKey || !paymentId) return null;

  const response = await fetch(`${NOWPAYMENTS_API}/payment/${encodeURIComponent(paymentId)}`, {
    headers: { 'x-api-key': apiKey }
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortKeysDeep(value[key]);
    }
    return sorted;
  }
  return value;
}

export function verifyNowPaymentsSignature(payload, signatureHeader) {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET;
  if (!secret || !signatureHeader || !payload || typeof payload !== 'object') {
    return false;
  }

  const canonical = JSON.stringify(sortKeysDeep(payload));
  const expectedHex = crypto.createHmac('sha512', secret).update(canonical).digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(String(signatureHeader).trim().toLowerCase(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
