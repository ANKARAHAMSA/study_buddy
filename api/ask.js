// Vercel serverless function: forwards a prompt to an LLM API.
// Provider is chosen by which key is set in Vercel environment variables:
//   GEMINI_API_KEY     -> Google Gemini (optional GEMINI_MODEL, default gemini-3.5-flash)
//   ANTHROPIC_API_KEY  -> Anthropic Claude (optional ANTHROPIC_MODEL, default claude-sonnet-5-5)
// If both are set, Gemini is used.

const MAX_PROMPT_CHARS = 40000;

async function askGemini(prompt, key) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
        },
      }),
    }
  );
  const data = await r.json();
  if (!r.ok) {
    const msg = (data && data.error && data.error.message) || "Gemini API error.";
    const e = new Error(msg);
    e.status = r.status;
    throw e;
  }
  const cand = data.candidates && data.candidates[0];
  const parts = (cand && cand.content && cand.content.parts) || [];
  return parts.map((p) => p.text || "").join("");
}

async function askAnthropic(prompt, key) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await r.json();
  if (!r.ok) {
    const msg = (data && data.error && data.error.message) || "Anthropic API error.";
    const e = new Error(msg);
    e.status = r.status;
    throw e;
  }
  return (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!geminiKey && !anthropicKey) {
    return res
      .status(500)
      .json({ error: "Server is missing GEMINI_API_KEY (or ANTHROPIC_API_KEY)." });
  }

  let prompt = req.body && req.body.prompt;
  if (typeof req.body === "string") {
    try { prompt = JSON.parse(req.body).prompt; } catch (_) { prompt = null; }
  }
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Missing prompt." });
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    return res.status(413).json({ error: "Prompt is too long." });
  }

  try {
    const text = geminiKey
      ? await askGemini(prompt, geminiKey)
      : await askAnthropic(prompt, anthropicKey);
    return res.status(200).json({ text });
  } catch (e) {
    const status = e && e.status === 429 ? 429 : 502;
    const msg = e && e.status ? e.message : "Could not reach the AI service.";
    return res.status(status).json({ error: msg });
  }
};
