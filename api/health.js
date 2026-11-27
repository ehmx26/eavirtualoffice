export default function handler(req, res) {
  const pageId = process.env.FB_PAGE_ID || '';
  const hasToken = Boolean(process.env.FB_PAGE_ACCESS_TOKEN);
  const hasSecret = Boolean(process.env.FB_APP_SECRET);
  const hasVerify = Boolean(process.env.FB_VERIFY_TOKEN);

  res.status(200).json({
    ok: true,
    service: 'EA Virtual Office API',
    pageName: 'The Worship Room',
    pageId: pageId || '1368002356390419',
    pageConfigured: Boolean(pageId && hasToken),
    env: {
      FB_PAGE_ID: Boolean(pageId),
      FB_PAGE_ACCESS_TOKEN: hasToken,
      FB_APP_SECRET: hasSecret,
      FB_VERIFY_TOKEN: hasVerify
    }
  });
}
