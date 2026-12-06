import { getOrdersCollection, isMongoConfigured } from '../../src/lib/db.js';
import { getNowPaymentStatus } from '../../src/lib/nowpayments.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const orderId = String(req.query?.orderId || '').trim().toUpperCase();
  if (!/^LX-[A-Z0-9]{4,12}$/.test(orderId)) {
    return res.status(400).json({ error: 'Invalid order ID' });
  }

  if (!isMongoConfigured()) {
    return res.status(503).json({ error: 'MongoDB is not configured.' });
  }

  const orders = await getOrdersCollection();
  const order = await orders.findOne({ orderId });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  let status = order.status;
  const payment = order.payment || null;
  const terminalStatuses = new Set(['finished', 'confirmed', 'failed', 'expired', 'refunded', 'placeholder_price']);

  if (payment?.paymentId && !terminalStatuses.has(status)) {
    const live = await getNowPaymentStatus(payment.paymentId);
    if (live?.payment_status && live.payment_status !== status) {
      status = live.payment_status;
      await orders.updateOne(
        { orderId },
        { $set: { status, 'payment.paymentStatus': status, updatedAt: new Date() } }
      );
    }
  }

  return res.status(200).json({
    orderId: order.orderId,
    status,
    totalUsd: order.totalUsd,
    items: order.items,
    paymentMethodName: order.paymentMethodName,
    payment: payment
      ? {
          mode: payment.mode,
          paymentId: payment.paymentId || null,
          payAddress: payment.payAddress || null,
          payAmount: payment.payAmount ?? null,
          payCurrency: payment.payCurrency || null,
          invoiceUrl: payment.invoiceUrl || null,
          expirationEstimateDate: payment.expirationEstimateDate || null
        }
      : null,
    createdAt: order.createdAt
  });
}
