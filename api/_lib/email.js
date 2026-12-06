import { Resend } from 'resend';

function getResendClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function getFromEmail() {
  return process.env.RESEND_FROM_EMAIL || 'LUXORA Market <orders@luxoramarket.lol>';
}

function getSiteUrl() {
  return (process.env.SITE_URL || 'https://luxoramarket.lol').replace(/\/$/, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatUsd(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
}

function renderEmailShell({ heading, intro, order, badgeText }) {
  const orderUrl = `${getSiteUrl()}/checkout?order=${encodeURIComponent(order.orderId)}`;
  const itemsHtml = order.items
    .map(
      item => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2b2823;color:#f7f6f2;font-size:14px;">
            ${escapeHtml(item.name)} <span style="color:#9e998e;">x${item.quantity}</span>
          </td>
          <td align="right" style="padding:10px 0;border-bottom:1px solid #2b2823;color:#efc372;font-size:14px;font-weight:600;">
            ${escapeHtml(formatUsd(item.lineTotal))}
          </td>
        </tr>`
    )
    .join('');

  return `
    <div style="margin:0;padding:32px 16px;background:#0e0e0d;font-family:Inter,Arial,sans-serif;color:#f7f6f2;">
      <div style="max-width:560px;margin:0 auto;background:#171718;border:1px solid #33302c;border-radius:14px;padding:28px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
          <span style="font-size:18px;font-weight:800;letter-spacing:-0.04em;color:#f7f6f2;">LUXORA <span style="color:#efc372;font-size:10px;letter-spacing:0.25em;">MARKET</span></span>
          <span style="padding:4px 10px;border-radius:999px;background:#241e14;border:1px solid #493c26;color:#efc372;font-size:11px;font-weight:700;text-transform:uppercase;">${escapeHtml(badgeText)}</span>
        </div>
        <h1 style="margin:0 0 10px;font-size:24px;line-height:1.2;letter-spacing:-0.03em;color:#f7f6f2;">${escapeHtml(heading)}</h1>
        <p style="margin:0 0 22px;color:#bab8b0;font-size:14px;line-height:1.6;">${escapeHtml(intro)}</p>
        <div style="background:#111110;border:1px solid #2b2823;border-radius:10px;padding:16px;margin-bottom:20px;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#9e998e;margin-bottom:8px;">Order ${escapeHtml(order.orderId)}</div>
          <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            ${itemsHtml}
            <tr>
              <td style="padding:14px 0 0;color:#bab8b0;font-size:14px;font-weight:600;">Total</td>
              <td align="right" style="padding:14px 0 0;color:#efc372;font-size:18px;font-weight:700;">${escapeHtml(formatUsd(order.totalUsd))}</td>
            </tr>
          </table>
        </div>
        <a href="${escapeHtml(orderUrl)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#ecc27a;color:#211b11;text-decoration:none;font-size:14px;font-weight:700;">View order status</a>
        <p style="margin:22px 0 0;color:#8e8a81;font-size:12px;line-height:1.5;">LUXORA Market · luxoramarket.lol</p>
      </div>
    </div>`;
}

export async function sendOrderCreatedEmail(order) {
  const resend = getResendClient();
  if (!resend) return { sent: false, skipped: 'RESEND_API_KEY not configured' };

  const result = await resend.emails.send({
    from: getFromEmail(),
    to: order.email,
    subject: `LUXORA Market Order ${order.orderId}`,
    html: renderEmailShell({
      heading: 'Order created',
      intro: 'We received your order details. Use the link below anytime to check payment and delivery progress.',
      order,
      badgeText: order.paymentMethodName || 'Crypto'
    })
  });
  return { sent: true, id: result?.data?.id || null };
}

export async function sendOrderConfirmedEmail(order) {
  const resend = getResendClient();
  if (!resend) return { sent: false, skipped: 'RESEND_API_KEY not configured' };

  const result = await resend.emails.send({
    from: getFromEmail(),
    to: order.email,
    subject: `Payment confirmed · Order ${order.orderId}`,
    html: renderEmailShell({
      heading: 'Payment confirmed',
      intro: 'Your payment has been confirmed on-chain and your order is now queued for fulfillment.',
      order,
      badgeText: 'Confirmed'
    })
  });
  return { sent: true, id: result?.data?.id || null };
}

export function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}
