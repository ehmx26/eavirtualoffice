export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use GET.' });
  }

  const pageId = process.env.FB_PAGE_ID;
  const token = process.env.FB_PAGE_ACCESS_TOKEN;

  if (!pageId || !token) {
    return res.status(400).json({
      ok: false,
      error: 'Missing FB_PAGE_ID or FB_PAGE_ACCESS_TOKEN in Vercel Environment Variables.'
    });
  }

  try {
    const graphVersion = 'v21.0';
    const fields = encodeURIComponent(
      'id,message,created_time,permalink_url,reactions.summary(true),comments.summary(true)'
    );
    const url = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(pageId)}/posts?fields=${fields}&limit=10&access_token=${encodeURIComponent(token)}`;

    const fbRes = await fetch(url);
    const data = await fbRes.json();

    if (!fbRes.ok || data.error) {
      return res.status(fbRes.status || 400).json({
        ok: false,
        error: data.error?.message || 'Failed to fetch Page posts.',
        details: data
      });
    }

    return res.status(200).json({
      ok: true,
      pageId,
      posts: data.data || []
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
