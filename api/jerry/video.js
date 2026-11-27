export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: 'GEMINI_API_KEY is not set in Vercel Environment Variables.'
    });
  }

  try {
    const {
      prompt = '',
      quote = '',
      durationSec = 8,
      model = 'gemini-omni-1.2-flash'
    } = req.body || {};

    const videoPrompt = [
      `Create a ${durationSec}-second peaceful Christian worship video concept and motion edit plan for "The Worship Room".`,
      prompt.trim() ? `Scene & motion prompt: ${prompt.trim()}.` : '',
      quote.trim() ? `Featured scripture: ${quote.trim()}.` : '',
      `Include camera movement, ambient lighting shifts, subtle soundscape cues, and on-screen text timing.`
    ]
      .filter(Boolean)
      .join(' ');

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: videoPrompt }]
          }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        error: data?.error?.message || 'Gemini video endpoint failed',
        details: data
      });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textOutput = parts.map(p => p.text).filter(Boolean).join('\n').trim();
    const videoPart = parts.find(p => p.inlineData?.mimeType?.startsWith('video/'));

    return res.status(200).json({
      ok: true,
      model,
      scriptOrNotes: textOutput,
      videoBase64: videoPart?.inlineData?.data || null,
      videoMimeType: videoPart?.inlineData?.mimeType || null
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || 'Unexpected server error'
    });
  }
}
