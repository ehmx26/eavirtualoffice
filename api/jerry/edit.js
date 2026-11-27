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
      verseRef = '',
      stylePreset = 'Golden Dawn & Soft Glow',
      imageBase64 = '',
      mimeType = 'image/png',
      model = 'gemini-nano-banana-2.1'
    } = req.body || {};

    if (!prompt.trim() && !quote.trim()) {
      return res.status(400).json({
        ok: false,
        error: 'Please provide an edit prompt or scripture quote.'
      });
    }

    const composedPrompt = [
      `Create and edit a serene, reverent worship visual for "The Worship Room" Facebook page.`,
      `Visual style: ${stylePreset}.`,
      prompt.trim() ? `Creative direction: ${prompt.trim()}.` : '',
      quote.trim() ? `Include clear, legible, refined scripture typography: ${quote.trim()}.` : '',
      verseRef.trim() ? `Include subtle verse attribution: ${verseRef.trim()}.` : '',
      `Keep the composition balanced, high-aesthetic, warm, and peaceful.`
    ]
      .filter(Boolean)
      .join(' ');

    const parts = [];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType,
          data: imageBase64
        }
      });
    }
    parts.push({ text: composedPrompt });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseModalities: ['TEXT', 'IMAGE']
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        error: data?.error?.message || 'Gemini API request failed',
        details: data
      });
    }

    const candidateParts = data?.candidates?.[0]?.content?.parts || [];
    const inlinePart = candidateParts.find(p => p.inlineData?.data);
    const textPart = candidateParts.find(p => typeof p.text === 'string');

    if (!inlinePart?.inlineData?.data) {
      return res.status(200).json({
        ok: false,
        error: 'No image returned by Gemini model.',
        notes: textPart?.text || '',
        raw: data
      });
    }

    return res.status(200).json({
      ok: true,
      model,
      mimeType: inlinePart.inlineData.mimeType || 'image/png',
      imageBase64: inlinePart.inlineData.data,
      notes: textPart?.text || 'Edited with Jerry via Gemini API.'
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || 'Unexpected server error'
    });
  }
}
