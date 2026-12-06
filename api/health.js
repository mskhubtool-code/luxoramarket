import { getDb, isMongoConfigured } from './_lib/db.js';
import { isResendConfigured } from './_lib/email.js';
import { isNowPaymentsConfigured } from './_lib/nowpayments.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let mongoConnected = false;
  let mongoError = null;
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      await db.command({ ping: 1 });
      mongoConnected = true;
    } catch (error) {
      mongoError = error?.message || 'MongoDB connection failed';
    }
  }

  return res.status(200).json({
    ok: true,
    service: 'luxoramarket',
    domain: process.env.SITE_URL || 'https://luxoramarket.lol',
    env: {
      mongodb: isMongoConfigured(),
      mongoConnected,
      resend: isResendConfigured(),
      nowpayments: isNowPaymentsConfigured()
    },
    ...(mongoError ? { mongoError } : {})
  });
}
