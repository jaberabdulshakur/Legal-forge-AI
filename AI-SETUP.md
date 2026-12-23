# Jaber Forge AI — secure backend setup

Jaber Forge is hosted on GitHub Pages, which serves static files and cannot keep an API key secret or run a private server. The AI backend in `worker/index.js` is designed for Cloudflare Workers.

## What this backend provides

- `GET /health` reports whether the Worker has an API key configured.
- `POST /api/ai` supports `assistant`, `review`, and `draft` tasks.
- Input validation, a 24,000-character limit, timeouts, safe error messages, and a strict GitHub Pages origin allow-list.
- The OpenAI key is read only from the Worker's encrypted `OPENAI_API_KEY` secret. It is never placed in browser code or committed to GitHub.

## Deploy

1. Create or sign in to a Cloudflare account and open **Workers & Pages**.
2. Create a Worker named `jaber-forge-ai`.
3. In the Worker editor, replace the starter code with the complete contents of `worker/index.js`, then deploy.
4. Open the Worker **Settings → Variables and Secrets**. Add a secret named `OPENAI_API_KEY` and paste the API key there. Never paste the key into GitHub, this chat, or the website's HTML.
5. Add a plain-text variable named `ALLOWED_ORIGIN` with value `https://jaberabdulshakur.github.io`.
6. Add a plain-text variable named `OPENAI_MODEL` with value `gpt-6-luna` (or another model enabled for your API project), then deploy again.
7. Open the Worker URL with `/health`. It should return JSON with `"ok":true` and `"configured":true`.

The supplied `wrangler.toml` is for command-line deployment; the dashboard setup above avoids needing a terminal.

## Cost and safety

OpenAI API usage is billed separately from a ChatGPT subscription. Set a budget/usage alert in the OpenAI API platform before using the public site. Add a Cloudflare rate-limiting rule for `/api/ai` before public launch to reduce automated abuse. Do not use real client-confidential, privileged, or sensitive legal documents until privacy, retention, security, and applicable professional obligations have been assessed.

This service provides general legal information and drafting support, not legal advice or a lawyer-client relationship. AI output can be wrong; verify legal authorities and have a qualified lawyer in the relevant jurisdiction review important work.
