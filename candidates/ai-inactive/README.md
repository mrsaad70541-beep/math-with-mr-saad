# Inactive study-assistant candidate (test-only, NOT loaded, NOT deployed, AI is OFF)

Status: preparation only. Nothing here is referenced by index.html or the service worker. No AI binding exists on the live worker, no model has been called, no account was added. Turning it on is a separate owner decision (see "Activation choices").

## Candidate model (one, qualified from official sources, 2026-11-29)
Cloudflare Workers AI `@cf/google/gemma-4-26b-a4b-it` on the existing Cloudflare account.
- Plan: the account is on Workers Free (dashboard "Current plan", read-only check). Workers Free includes 10,000 neurons/day at no charge; more needs Workers Paid. https://developers.cloudflare.com/workers-ai/platform/pricing/
- Model licence: Apache License 2.0, text read at https://ai.google.dev/gemma/docs/gemma_4_license (no separate prohibited-use policy appears in that text). Model card: https://ai.google.dev/gemma/docs/core/model_card_4 (licence: Apache 2.0).
- Data: https://developers.cloudflare.com/workers-ai/platform/data-usage/ says zero data retention for inference and no training on Customer Content. Content we store or log ourselves is not covered. The model page lists "Zero data retention": https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Languages: the model card says "out-of-the-box support for 35+ languages, pre-trained on 140+ languages". It does not name Arabic. Arabic and maths answer quality are NOT verified.
- The model page's "Terms and License" link (opened 2026-11-29) points to the same Apache 2.0 text above, so the model page adds no extra model terms. Cloudflare's own terms for the service are below.
- Not verified: what a Free account does after 10,000 neurons (only secondary sources say requests fail). Arabic and maths quality.
- The catalog changes (other models were deprecated or removed): the name must be re-checked before any activation.

## What is in this folder
- ai.js: dormant client. Inert unless window.SAAD_AI = { url: "https://.../api/ai/ask", notice: "<owner-approved notice>" } is set. No notice text means no assistant. Sends only {q} (max 500 chars) as text/plain, no cookies, no storage, no history. Needs a consent tick every time it opens. Answers are shown with textContent only. 20 s timeout, one request at a time, plain messages for 429 (daily cap), 422 (personal data) and other errors.
- client-test.mjs: 22 checks (puppeteer-core, Chrome, a stub page and stubbed endpoint, no network). Needs: ai.js in the same folder, node_modules with puppeteer-core, Chrome at /usr/bin/google-chrome. Run: node client-test.mjs. A deliberately broken client (innerHTML) fails the hostile-answer check.

## Server contract (the adapter source is worker code and is not published here)
POST /api/ai/ask, body {"q": string}, exactly that one key.
- 404 unless env AI_ASSISTANT=1 AND STUDENT_ACCESS=1 (the student gate) AND an AI binding exists. Otherwise it behaves like any unknown route.
- 405 non-POST. 403 wrong or missing Origin. 400 bad JSON, extra keys, empty, over 500 chars, body over 2000. 422 if the question looks like an email address or a phone number.
- Hard daily REQUEST cap (default 150, stored as one counter row per day, no content). This is a request count, NOT a proven neuron-cost cap: neurons depend on tokens, the model and reasoning output, and 150 requests was never measured against the 10,000 neuron allocation. Never present it as a zero-cost guarantee. The dashboard showed Workers Free as the current plan; that screen does not prove that no billing method is on file or that overage can never be charged. Cost behavior must be re-verified from official sources before any activation, and no cost claim here goes beyond the evidence. 429 over the cap. 503 if the counter store fails (fails closed, the model is not called).
- One fixed system prompt, the question only in the user role, max_tokens 400, one pinned model. 502 with a generic body on any model error or empty output. Answer capped at 2000 chars. Cache-Control: no-store.
- The question and the answer are never logged, stored or returned in errors.
Local proof (synthetic, fake AI binding and a stand-in for one D1 statement): 29/29 adapter checks. The counter SQL was also run against a real local D1 (1, 2, 3). With the route wired into a local copy of the worker, real wrangler dev returned 404 for POST and GET both with no flags and with both flags set but no AI binding.

## Cloudflare terms that apply (read 2026-11-29; not legal advice)
Account-holder terms versus end-user processing are different things.
- Account holder: the Self-Serve Subscription Agreement (https://www.cloudflare.com/terms/) binds the account owner. Cloudflare's Privacy Policy (https://www.cloudflare.com/privacypolicy/) says its Websites and Services are "not intended for, nor designed to attract, individuals under the age of eighteen" and that it does not knowingly collect personal information from under-18s. That policy also says it does not apply to customers' own apps, and customers are "solely responsible" for compliance with the laws on collecting personal information from their End Users. So the under-18 sentence is about Cloudflare's own relationship, and the end-user duty sits with the app owner. No age-of-majority clause was found in the Agreement text by keyword search; this is not a full legal read.
- Service terms for Workers AI (https://www.cloudflare.com/service-specific-terms-developer-platform/, "Cloudflare Workers AI; AI Gateway"): inputs and outputs are Customer Content; the customer is solely responsible for outputs, which may be inaccurate; models are Third-Party Products provided "AS IS" with no indemnity, and the customer must follow the model provider's terms (here Apache 2.0); the customer is solely responsible for its End Users and any obligation to them; Cloudflare may limit or suspend access for suspected violations.
- Personal data: Self-Serve Agreement section 6.1 makes Cloudflare a processor under its Data Processing Addendum for personal data of EU/UK data subjects and CCPA personal information. It names no other law. So the DPA's coverage of Egyptian users is not established by these terms.
- Data handling: https://developers.cloudflare.com/workers-ai/platform/data-usage/ (zero retention, no training, stored only if we store or log; operational metadata is kept without content).

## Unresolved external obligations (not user preferences, not settled by a yes)
- The app's legal audience and jurisdiction have NOT been established, and this note does not anchor it to any one country. It serves students and teaching content for more than one market, and which laws apply (and to whom) is an open question. As one example only, Egypt's Personal Data Protection Law (Law 151 of 2020) and its Executive Regulations (Decree 816 of 2025) were looked at in secondary summaries (https://pdpc.gov.eg/laws , https://www.legal500.com/intelligence/egypt/privacy/from-policy-to-practice-egypt-issues-executive-regulations-of-the-personal-data-protection-law) that mention guardian consent for children and limits on sending data abroad. The primary text was not verified and applicability was not determined. Whether a free-text maths question is personal data, and what a compliant notice would be, are open legal questions. This is a bounded unresolved finding, not legal clearance, and not something a user's yes settles.
- No other jurisdiction was assessed.

## Synthetic-only quality check on the public playground (https://playground.ai.cloudflare.com/)
Page read signed-out, nothing typed or sent. It needs no account and no sign-in. It shows: "By using the AI Playground, you agree to our Terms and Privacy Policy. We use necessary cookies only. Models may have third-party licenses." The Terms link is the Website Terms (https://www.cloudflare.com/website-terms/). Those terms grant Cloudflare a perpetual, irrevocable, sublicensable licence to any Content submitted, which is not the Workers AI zero-retention commitment. So the playground does involve accepting terms by use, and the zero-retention and no-training commitments should not be assumed to apply there. No cost and no account change is shown, but whether playground use counts against the account allowance is not documented. Recommendation: do not run it yet. If it is later approved, use only text written for the test (no student, book or third-party content).

## Activation choices (not made, not assumed)
1. The legal basis and notice for sending a student's question text to Cloudflare. This is an external-obligations question (see above), not a preference: a user's yes does not settle it, and the owner-approved notice text must follow from the answer.
2. An Arabic and maths quality check on text that holds no student data, and a decision on the daily cap.
3. A worker deploy that adds the AI binding and the route, plus a bindings-parity check and keeping prompts out of the worker's observability logs.
4. The student gate (STUDENT_ACCESS) must be on, which is its own launch decision.
