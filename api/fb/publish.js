export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  const pageId = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN;

  if (!pageId || !token) {
    return res.status(400).json({
      ok: false,
      error: 'Missing FB_PAGE_ID or FB_PAGE_ACCESS_TOKEN in Vercel Environment Variables.'
    });
  }

  const { message, imageUrl, scheduledPublishTime } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ ok: false, error: 'Message is required.' });
  }

  try {
    const graphVersion = 'v21.0';
    let endpoint = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(pageId)}/feed`;
    const body = new URLSearchParams({
      message: String(message).trim(),
      access_token: token
    });

    if (imageUrl && String(imageUrl).trim()) {
      endpoint = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(pageId)}/photos`;
      body.set('url', String(imageUrl).trim());
    }

    if (scheduledPublishTime) {
      body.set('published', 'false');
      body.set('scheduled_publish_time', String(scheduledPublishTime));
    }

    const fbRes = await fetch(endpoint, {
      method: 'POST',
      body
    });
    const data = await fbRes.json();

    if (!fbRes.ok || data.error) {
      return res.status(fbRes.status || 400).json({
        ok: false,
        error: data.error?.message || 'Facebook Graph API publish failed.',
        details: data
      });
    }

    return res.status(200).json({
      ok: true,
      postId: data.id || data.post_id,
      pageId,
      scheduled: Boolean(scheduledPublishTime),
      raw: data
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
