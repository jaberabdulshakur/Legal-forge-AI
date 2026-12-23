# Jaber Forge

**A responsive legal workspace for a worldwide audience.**

Jaber Forge is an independent legal-work support prototype. It includes a browser-based contract checklist, document outline builder, locally saved drafts, and an optional OpenAI-powered assistant through a separate secure backend.

## Current capabilities

- Responsive ivory, champagne-gold and emerald interface for mobile and desktop.
- Heuristic contract checklist scan (keyword-based; not a legal opinion).
- First-draft outlines for common document types.
- Local browser saving, copy and text-file download.
- AI assistant interface for legal information, contract analysis and drafting when the Cloudflare Worker backend is configured.

## Hosting and AI architecture

The website is hosted as static files on GitHub Pages. GitHub Pages cannot safely hold an OpenAI API key or run a private backend. The separate Cloudflare Worker in `worker/index.js` calls the OpenAI Responses API. The API key must be added as an encrypted Cloudflare Worker secret named `OPENAI_API_KEY`; never put it in this repository or browser code.

See [AI-SETUP.md](./AI-SETUP.md) for deployment steps. After deploying the Worker, open the Legal Assistant page on the website and save the Worker URL in the service-address field.

## Important limitations and safety

AI output may be incorrect, incomplete, or out of date. Verify all legal authorities and important conclusions against reliable, current sources. Identify the relevant jurisdiction and have a qualified lawyer review important decisions and documents. This tool is not a law firm, does not provide legal advice, and does not create a lawyer-client relationship.

Do not submit confidential, privileged, personal, or commercially sensitive information unless you have assessed the service's privacy, security, data-retention, and professional obligations. OpenAI API usage is billed separately from ChatGPT subscriptions. Set an API budget and configure Cloudflare rate limiting before making the public AI endpoint available.

## Run locally

Open `index.html` in a modern browser for the non-AI prototype. The AI features require the separately deployed Cloudflare Worker and a configured API key.
