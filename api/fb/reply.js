export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const pageId = process.env.FB_PAGE_ID;
  if (!token) {
    return res.status(400).json({
      ok: false,
      error: 'Missing FB_PAGE_ACCESS_TOKEN in Vercel Environment Variables.'
    });
  }

  const { targetId, recipientId, message } = req.body || {};
  const replyText = String(message || '').trim();
  if (!replyText) {
    return res.status(400).json({ ok: false, error: 'Reply message is required.' });
  }

  try {
    const graphVersion = 'v21.0';
    let endpoint = '';
    let payload = {};

    if (targetId) {
      endpoint = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(String(targetId).trim())}/comments`;
      payload = { message: replyText, access_token: token };
    } else if (recipientId) {
      endpoint = `https://graph.facebook.com/${graphVersion}/me/messages`;
      payload = {
        recipient: { id: String(recipientId).trim() },
        message: { text: replyText },
        access_token: token
      };
    } else {
      return res.status(400).json({
        ok: false,
        error: 'Provide targetId (for a comment) or recipientId (for a Messenger DM).'
      });
    }

    const fbRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await fbRes.json();

    if (!fbRes.ok || data.error) {
      return res.status(fbRes.status || 400).json({
        ok: false,
        error: data.error?.message || 'Facebook reply failed.',
        details: data
      });
    }

    return res.status(200).json({
      ok: true,
      pageId: pageId || null,
      replyId: data.id || data.message_id || null,
      raw: data
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
