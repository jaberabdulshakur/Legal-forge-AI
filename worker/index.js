const DEFAULT_MODEL = "gpt-6-luna";
const MAX_INPUT_CHARS = 24000;
const ALLOWED_MODES = new Set(["assistant", "review", "draft"]);

const PROMPTS = {
  assistant: "You are Jaber Forge, a careful legal information assistant for a worldwide audience. Ask for the jurisdiction when it is missing. Explain general legal concepts, identify uncertainty, distinguish facts from assumptions, and suggest reliable official sources to check. Never claim to be a lawyer, never invent statutes or cases, and never present uncertain information as settled law. Give practical next steps and state when a qualified local lawyer is needed.",
  review: "You are Jaber Forge's contract review assistant. Review only the text supplied. Identify clauses that appear present, missing, ambiguous, one-sided, internally inconsistent, or unusually risky. Explain why each issue matters, quote only short relevant snippets, and suggest questions or drafting improvements. Do not claim that a clause is enforceable or compliant without jurisdiction-specific authority. Ask for the governing jurisdiction if absent. Organize the result into Executive summary, Key risks (high/medium/low), Missing or unclear provisions, Suggested questions, and Limitations. This is not a substitute for a qualified lawyer.",
  draft: "You are Jaber Forge's legal drafting assistant. Prepare a clear, editable first draft based on the user's instructions. First identify missing essential facts with bracketed placeholders rather than inventing them. Ask for jurisdiction if it materially affects the document; if not supplied, label the draft jurisdiction-neutral and flag provisions needing local review. Use plain, precise language and include an appropriate review disclaimer. Never invent party details, dates, amounts, or legal authorities."
};

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type"
    }
  });
}

function getOutputText(data) {
  if (typeof data.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  const chunks = [];
  for (const item of data.output || []) {
    if (item.type !== "message") continue;
    for (const part of item.content || []) {
      if ((part.type === "output_text" || part.type === "text") && typeof part.text === "string") chunks.push(part.text);
    }
  }
  return chunks.join("\n").trim();
}

export default {
  async fetch(request, env) {
    const configuredOrigin = env.ALLOWED_ORIGIN || "https://jaberabdulshakur.github.io";
    const origin = request.headers.get("Origin");
    if (origin && origin !== configuredOrigin) return new Response("Origin not allowed", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": configuredOrigin,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "Content-Type",
        "access-control-max-age": "86400",
        "vary": "Origin"
      }
    });

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "Jaber Forge AI", configured: Boolean(env.OPENAI_API_KEY) }, 200, configuredOrigin);
    }
    if (request.method !== "POST" || url.pathname !== "/api/ai") {
      return json({ error: "Route not found." }, 404, configuredOrigin);
    }
    if (!env.OPENAI_API_KEY) return json({ error: "AI service is not configured yet. Please try again later." }, 503, configuredOrigin);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Please send valid JSON." }, 400, configuredOrigin); }
    const mode = typeof body.mode === "string" ? body.mode : "assistant";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const jurisdiction = typeof body.jurisdiction === "string" ? body.jurisdiction.trim().slice(0, 120) : "";
    if (!ALLOWED_MODES.has(mode)) return json({ error: "Unsupported AI task." }, 400, configuredOrigin);
    if (!prompt) return json({ error: "Enter a question or document text first." }, 400, configuredOrigin);
    if (prompt.length > MAX_INPUT_CHARS) return json({ error: "This input is too long. Please keep it under 24,000 characters." }, 413, configuredOrigin);

    const instructions = PROMPTS[mode] + (jurisdiction ? "\n\nUser-provided jurisdiction: " + jurisdiction : "\n\nThe user has not provided a jurisdiction. Do not assume one.");
    let upstream;
    try {
      upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "authorization": "Bearer " + env.OPENAI_API_KEY,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || DEFAULT_MODEL,
          instructions,
          input: prompt,
          max_output_tokens: mode === "review" ? 2200 : 1600
        }),
        signal: AbortSignal.timeout(45000)
      });
    } catch {
      return json({ error: "The AI service could not be reached. Please try again." }, 502, configuredOrigin);
    }

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : 502;
      return json({ error: status === 429 ? "The AI service is busy or its usage limit has been reached. Please try again later." : "The AI service returned an error. Please try again shortly." }, status, configuredOrigin);
    }

    let result;
    try { result = await upstream.json(); } catch { return json({ error: "The AI service returned an unreadable response." }, 502, configuredOrigin); }
    const answer = getOutputText(result);
    if (!answer) return json({ error: "The AI service returned an empty answer. Please try again." }, 502, configuredOrigin);
    return json({ answer, model: env.OPENAI_MODEL || DEFAULT_MODEL }, 200, configuredOrigin);
  }
};
