// Proxy between the GitHub Pages chat and TypeSafe's Jev.
// The API key lives only here, as the TYPESAFE_API_KEY secret.
const MAX_CHARS = 1000;

const TONE_QUESTION = {
  type: "choice",
  instructions: "What is the tone of the customer message in `message`?",
  criteria: {
    angry: "Hostile or aggressive: insults, threats, harsh demands",
    frustrated: "Tired or let down, e.g. a repeated problem, without hostility",
    happy: "Satisfied, thankful or positive",
    neutral: "A plain question or fact with no clear emotion",
  },
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = origin === env.ALLOWED_ORIGIN || origin.startsWith("http://localhost");
    const cors = {
      "Access-Control-Allow-Origin": allowed ? origin : env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };
    const reply = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
    if (!allowed) return reply({ error: "origin_not_allowed" }, 403);

    let message;
    try {
      message = String((await request.json()).message || "").trim();
    } catch {
      return reply({ error: "invalid_json" }, 400);
    }
    if (!message) return reply({ error: "empty_message" }, 400);
    if (message.length > MAX_CHARS) return reply({ error: "message_too_long" }, 413);

    const upstream = await fetch("https://api.typesafe.ai/v1/systemone", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.TYPESAFE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "jev-latest", state: { message }, questions: { tone: TONE_QUESTION } }),
    });
    if (!upstream.ok) return reply({ error: "upstream_error", status: upstream.status }, 502);

    const data = await upstream.json();
    const tone = data.answers?.tone;
    return reply({ model: data.model, choice: tone?.choice, probabilities: tone?.probabilities });
  },
};
