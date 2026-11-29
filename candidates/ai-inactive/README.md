# Inactive study-assistant candidate (test-only, NOT loaded, NOT deployed, AI is OFF)

Status: preparation only. Nothing here is referenced by index.html or the service worker. No AI binding exists on the live worker, no model has been called, no account was added. Turning it on is a separate owner decision (see "Activation choices").

## Candidate model (one, qualified from official sources, 2026-11-29)
Cloudflare Workers AI `@cf/google/gemma-4-26b-a4b-it` on the existing Cloudflare account.
- Plan: the account is on Workers Free (dashboard "Current plan", read-only check). Workers Free includes 10,000 neurons/day at no charge; more needs Workers Paid. https://developers.cloudflare.com/workers-ai/platform/pricing/
- Model licence: Apache License 2.0, text read at https://ai.google.dev/gemma/docs/gemma_4_license (no separate prohibited-use policy appears in that text). Model card: https://ai.google.dev/gemma/docs/core/model_card_4 (licence: Apache 2.0).
- Data: https://developers.cloudflare.com/workers-ai/platform/data-usage/ says zero data retention for inference and no training on Customer Content. Content we store or log ourselves is not covered. The model page lists "Zero data retention": https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Languages: the model card says "out-of-the-box support for 35+ languages, pre-trained on 140+ languages". It does not name Arabic. Arabic and maths answer quality are NOT verified.
- Not verified: the Cloudflare page lists a "Terms and License" link that was not opened, so any extra Cloudflare-hosted terms for this model are unconfirmed. Whether a free account throttles or fails after 10,000 neurons is stated only by secondary sources.
- The catalog changes (other models were deprecated or removed): the name must be re-checked before any activation.

## What is in this folder
- ai.js: dormant client. Inert unless window.SAAD_AI = { url: "https://.../api/ai/ask", notice: "<owner-approved notice>" } is set. No notice text means no assistant. Sends only {q} (max 500 chars) as text/plain, no cookies, no storage, no history. Needs a consent tick every time it opens. Answers are shown with textContent only. 20 s timeout, one request at a time, plain messages for 429 (daily cap), 422 (personal data) and other errors.
- client-test.mjs: 22 checks (puppeteer-core, Chrome, a stub page and stubbed endpoint, no network). Needs: ai.js in the same folder, node_modules with puppeteer-core, Chrome at /usr/bin/google-chrome. Run: node client-test.mjs. A deliberately broken client (innerHTML) fails the hostile-answer check.

## Server contract (the adapter source is worker code and is not published here)
POST /api/ai/ask, body {"q": string}, exactly that one key.
- 404 unless env AI_ASSISTANT=1 AND STUDENT_ACCESS=1 (the student gate) AND an AI binding exists. Otherwise it behaves like any unknown route.
- 405 non-POST. 403 wrong or missing Origin. 400 bad JSON, extra keys, empty, over 500 chars, body over 2000. 422 if the question looks like an email address or a phone number.
- Hard daily request cap (default 150, stored as one counter row per day, no content). 429 over the cap. 503 if the counter store fails (fails closed, the model is not called).
- One fixed system prompt, the question only in the user role, max_tokens 400, one pinned model. 502 with a generic body on any model error or empty output. Answer capped at 2000 chars. Cache-Control: no-store.
- The question and the answer are never logged, stored or returned in errors.
Local proof (synthetic, fake AI binding and a stand-in for one D1 statement): 29/29 adapter checks. The counter SQL was also run against a real local D1 (1, 2, 3). With the route wired into a local copy of the worker, real wrangler dev returned 404 for POST and GET both with no flags and with both flags set but no AI binding.

## Activation choices (not made, not assumed)
1. Whether a student's question text may be sent to Cloudflare as a processor, and what the owner-approved notice says. A generic yes does not settle the age and processor obligations: the source-backed obligations for minors must be resolved first. Cloudflare's privacy policy (https://www.cloudflare.com/privacypolicy/) says its own services are not directed at under-18s, which concerns its account holders and does not decide this.
2. An Arabic and maths quality check on text that holds no student data, and a decision on the daily cap.
3. A worker deploy that adds the AI binding and the route, plus a bindings-parity check and keeping prompts out of the worker's observability logs.
4. The student gate (STUDENT_ACCESS) must be on, which is its own launch decision.
