const GEMINI_TIMEOUT_MS = 20000;
const RETRY_DELAY_MS = 2000;
const RETRYABLE_STATUSES = [429, 503];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiOnce(prompt, apiKey, model) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const body = await res.text();
      console.error('Gemini request failed', res.status, body.slice(0, 300));
      const err = new Error(`Gemini HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned no text');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function rankWithGemini(prompt) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite').trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  try {
    return await callGeminiOnce(prompt, apiKey, model);
  } catch (err) {
    // Retry once only for overload (503) or quota (429) errors
    if (!RETRYABLE_STATUSES.includes(err.status)) throw err;
    await sleep(RETRY_DELAY_MS);
    return callGeminiOnce(prompt, apiKey, model);
  }
}

module.exports = { rankWithGemini };