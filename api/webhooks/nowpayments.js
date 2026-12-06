import { getOrdersCollection, isMongoConfigured } from '../../src/lib/db.js';
import { sendOrderConfirmedEmail } from '../../src/lib/email.js';
import { verifyNowPaymentsSignature } from '../../src/lib/nowpayments.js';

const PAID_STATUSES = new Set(['confirmed', 'finished']);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const signature = req.headers['x-nowpayments-sig'];

  if (!verifyNowPaymentsSignature(payload, signature)) {
    return res.status(401).json({ error: 'Invalid NOWPayments IPN signature' });
  }

  const orderId = String(payload.order_id || '').trim();
  const paymentStatus = String(payload.payment_status || '').trim().toLowerCase();
  if (!orderId || !paymentStatus) {
    return res.status(400).json({ error: 'Missing order_id or payment_status' });
  }

  if (!isMongoConfigured()) {
    return res.status(503).json({ error: 'MongoDB is not configured' });
  }

  const orders = await getOrdersCollection();
  const existing = await orders.findOne({ orderId });
  if (!existing) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const updateFields = {
    status: paymentStatus,
    'payment.paymentStatus': paymentStatus,
    'payment.actuallyPaid': payload.actually_paid ?? null,
    'payment.outcomeAmount': payload.outcome_amount ?? null,
    updatedAt: new Date()
  };

  let emailSent = false;
  if (PAID_STATUSES.has(paymentStatus) && !existing.confirmationEmailSent) {
    try {
      const resEmail = await sendOrderConfirmedEmail({ ...existing, status: paymentStatus });
      if (resEmail.sent) {
        updateFields.confirmationEmailSent = true;
        emailSent = true;
      }
    } catch {
      // Keep webhook 200 so NOWPayments does not retry infinitely on transient mail error
    }
  }

  await orders.updateOne({ orderId }, { $set: updateFields });
  return res.status(200).json({ ok: true, orderId, status: paymentStatus, emailSent });
}
