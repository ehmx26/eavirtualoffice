import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const expectedToken = process.env.FB_VERIFY_TOKEN || 'ea_worship_verify_2026';

    if (mode === 'subscribe' && token === expectedToken) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Verification failed');
  }

  if (req.method === 'POST') {
    const appSecret = process.env.FB_APP_SECRET;
    const signature = req.headers['x-hub-signature-256'];

    if (appSecret && signature) {
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      const expectedSig = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expectedSig);

      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(401).json({ ok: false, error: 'Invalid signature' });
      }
    }

    return res.status(200).json({ received: true });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
