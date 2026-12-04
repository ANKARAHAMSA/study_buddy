// Vercel serverless function: forwards a prompt to the Anthropic API.
// Requires the ANTHROPIC_API_KEY environment variable (set it in Vercel).
// Optional: ANTHROPIC_MODEL (default claude-sonnet-5-5).

const MAX_PROMPT_CHARS = 40000;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY." });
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
      return res.status(502).json({ error: msg });
    }
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: "Could not reach the Anthropic API." });
  }
};
