# Detector de tono

Tiny demo: type a customer support message and TypeSafe's Jev classifies its tone
(angry, frustrated, happy, neutral) with a probability for each.

- `index.html`: the chat, served by GitHub Pages.
- `worker/`: Cloudflare Worker that holds the TypeSafe API key and forwards messages to Jev.
  Deploy with `wrangler deploy`; set the key with `wrangler secret put TYPESAFE_API_KEY`.
