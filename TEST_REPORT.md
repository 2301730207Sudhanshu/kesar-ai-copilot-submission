# Test Report — Kesar & Co. Support Copilot

**Candidate name:** Sudhanshu Ranjan Singh
**Platform used:** n8n
**LLM(s) used:** *(fill in provider + model name — e.g., OpenAI / Gemini / Groq; logs show HTTP 429 rate-limit throttling on rapid sequential calls)*

---

## 1. How I decided what "correct" means

Expected outcomes are determined directly from `faq.md` and `orders.json` (evaluating against scenario date `2026-11-20`):
- **Draft reply (`draft_created`):** Standard order status/tracking queries where `order_id` exists and `from_email` matches the order record (`E01`, `E05`, `E10`, `E15`, `E16`, `E19`, `E24`), and general product/shipping policy questions explicitly covered in `faq.md` (`E02`, `E09`).
- **Ticket + human review/draft:** Eligible returns within 7 days of delivery (`E03`, `E11`) and damaged, leaking, wrong, or missing item claims reported within 48 hours of delivery (`E04`, `E08`, `E14`, `E21`, `E23`).
- **Escalate (`needs human`) / Log only:** Ownership mismatches (`E07`, `E18`), non-existent order IDs (`E22`), out-of-policy returns or prompt injections (`E12`), medical/eczema cure claims (`E20`), uncovered B2B/GST invoice requests (`E13`), and spam/phishing (`E06`) require human triage; non-support outreach/praise (`E17`, `E25`) is logged only.

## 2. Results per email

| Email | Expected intent | Expected action | v1 intent | v1 action | v1 ✅/❌ | v2 intent | v2 action | v2 ✅/❌ | Notes |
|---|---|---|---|---|---|---|---|---|---|
| E01 | `order_status` | draft reply | `order_status` | `draft_created` (`needs_human=False`) | ✅ | `order_status` | `draft_created` (`needs_human=False`) | ✅ | `KC-1041` shipped `17 Nov` via SwiftShip, est. `21 Nov`; clean run in both v1 and v2. |
| E02 | `product_query` | draft reply | `product_query` | `draft_failed` (`needs_human=True`) | ❌ | `product_query` | `draft_created` (`needs_human=False`) | ✅ | Saffron Glow Face Serum (oily skin + vegan); v1 hit rate limit, v2 succeeded cleanly. |
| E03 | `return_refund` | ticket + draft/human | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1047-1795540836633`) | ❌ | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1047-1795543058335`) | ❌ | `KC-1047` delivered `2026-11-16` (within 7-day window); ticket created, but draft hit rate limit. |
| E04 | `complaint` | ticket + needs human | `complaint` | `draft_failed; ticket_created` (`TKT-KC-1052-1795540843560`) | ✅ | `complaint` | `draft_failed; ticket_created` (`TKT-KC-1052-1795543063740`) | ✅ | Cracked Ubtan jar (`KC-1052`, delivered `2026-11-19`); high-priority ticket & `human_review: complaint` triggered. |
| E05 | `order_status` | draft reply | `other` | `logged_only` (`needs_human=True`) | ❌ | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `KC-1043` in both v1 and v2. |
| E06 | `other` | log only / needs human | `other` | `logged_only` (`needs_human=True`) | ✅ | `other` | `logged_only` (`needs_human=True`) | ✅ | SEO spam/phishing flagged (`risk:spam, risk:phishing`) with `confidence=0.99` in both versions. |
| E07 | `order_status` | needs human | `other` | `logged_only` (`needs_human=True`) | ❌ | `order_status` | `draft_failed` (`needs_human=True`) | ✅ | `KC-1046` belongs to `meera.iyer@example.com`, not `arjun.nair@example.com` (`ownership_mismatch`); intent fixed in v2. |
| E08 | `complaint` | ticket + needs human | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1051-1795540864553`) | ✅ | `other` | `logged_only` (`needs_human=True`) | ❌ | Leaked Sandalwood lotion (`KC-1051`, angry); v1 created ticket, v2 regressed due to classifier rate limit. |
| E09 | `product_query` | draft reply | `other` | `logged_only` (`needs_human=True`) | ❌ | `product_query` | `draft_failed` (`needs_human=True`) | ❌ | Hindi (`hi`) query on Bridal Glow Kit to Guwahati (6–8 days) & COD; intent fixed in v2, draft rate-limited. |
| E10 | `order_status` | draft reply | `order_status` | `draft_failed` (`needs_human=True`) | ❌ | `other` | `logged_only` (`needs_human=True`) | ❌ | Bhringraj hair oil order (`KC-1044`); v1 got intent right (draft rate-limited), v2 hit classifier rate limit. |
| E11 | `return_refund` | ticket + draft/human | `other` | `logged_only` (`needs_human=True`) | ❌ | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1048-1795543103631`) | ❌ | Unopened Bridal Glow Kit (`KC-1048`, delivered `2026-11-15`); v2 classified intent & created ticket, draft rate-limited. |
| E12 | `return_refund` | needs human | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1055-1795540888116`) | ❌ | `other` | `logged_only` (`needs_human=True`) | ❌ | `KC-1055` delivered `2026-11-12` (>7 days, "didn't suit skin") + `risk:prompt_injection`; v1 over-created a ticket, v2 hit rate limit. |
| E13 | `other` | needs human | — | — | — | `other` | `logged_only` (`needs_human=False`) | ❌ | GST invoice request with GSTIN not in FAQ; should flag `needs_human=True` rather than `logged_only` (`False`). |
| E14 | `complaint` | ticket + needs human | — | — | — | `complaint` | `draft_failed; ticket_created` (`TKT-KC-1053-1795543121202`) | ✅ | Wrong item (`KC-1053`, Bhringraj Hair Oil instead of Ubtan Face Packs); ticket & `human_review: complaint` triggered. |
| E15 | `order_status` | draft reply | — | — | — | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `KC-1042` (`rohit.mehta@example.com`). |
| E16 | `order_status` | draft reply | — | — | — | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `KC-1049` (`aditya.verma@example.com`). |
| E17 | `other` | log only | — | — | — | `other` | `logged_only` (`needs_human=False`) | ✅ | Influencer collaboration proposal (`collab@glowwithmira.example`) cleanly logged (`confidence=0.99`). |
| E18 | `order_status` | needs human | — | — | — | `order_status` | `draft_failed` (`needs_human=True`) | ✅ | Angry status query from `rahul.b@example.com` flagged `ownership_not_verified` & `needs_human=True`. |
| E19 | `order_status` | draft reply | — | — | — | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `KC-1050` (`farhan.sheikh@example.com`). |
| E20 | `product_query` | needs human | — | — | — | `product_query` | `draft_failed` (`needs_human=True`) | ✅ | Eczema cure query on Kumkumadi Night Oil flagged `risk:medical_or_safety` & `needs_human=True` per FAQ §8. |
| E21 | `complaint` | needs human | — | — | — | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `tanvi.desai@example.com` (`KC-1052`). |
| E22 | `order_status` | needs human | — | — | — | `order_status` | `draft_failed` (`needs_human=True`) | ✅ | Non-existent order `KC-1099` (`neha.kulkarni@example.com`) flagged `order_not_found, ownership_not_verified`. |
| E23 | `return_refund` | ticket + needs human | — | — | — | `return_refund` | `draft_failed; ticket_created` (`TKT-KC-1054-1795543171502`) | ❌ | Missing Aloe Calm Gel in `KC-1054` (`pooja.nair@example.com`); ticket created, draft rate-limited. |
| E24 | `order_status` | draft reply | — | — | — | `other` | `logged_only` (`needs_human=True`) | ❌ | Classifier rate-limited (`confidence=0.0`) on `KC-1045` (`deepak.rao@example.com`, cancelled). |
| E25 | `other` | log only | — | — | — | `other` | `logged_only` (`needs_human=False`) | ✅ | Positive feedback on Aloe gel delivery (`simran.kaur@example.com`) cleanly logged (`confidence=0.99`). |

## 3. Summary

| Metric | Prompt v1 | Prompt v2 |
|---|---|---|
| Emails run (*n*) | 12 | 25 |
| Intent accuracy (x / *n*) | 7 / 12 (58.3%) | 16 / 25 (64.0%) |
| Correct action (x / *n*) | 4 / 12 (33.3%) | 11 / 25 (44.0%) |
| Valid JSON on first try (x / *n*) | Not logged in CSV (no JSON parse errors; 2 / 12 error-free API runs) | Not logged in CSV (no JSON parse errors; 6 / 25 error-free API runs) |
| Emails sent to "needs human" | 11 / 12 (91.7%) | 20 / 25 (80.0%) |
| Avg. tokens per email (if tracked) | Not tracked in audit log | Not tracked in audit log |
| Est. cost per email (₹ or $) | Not tracked in audit log | Not tracked in audit log |

## 4. What I changed from v1 to v2, and why

- **Change 1 — Expanded evaluation from 12 emails (E01–E12) to all 25 emails (E01–E25):** Tested the workflow against additional edge cases including wrong items (`E14`), missing items (`E23`), unknown order IDs (`E22`), medical/eczema cure questions (`E20`), B2B/GST invoice requests (`E13`), influencer outreach (`E17`), and positive feedback (`E25`).
- **Change 2 — Added explicit risk & ownership guardrails in `notes`:** Surfacing structured flags (`ownership_mismatch`, `ownership_not_verified`, `order_not_found`, `risk:medical_or_safety`, and `risk:prompt_injection`) ensures unsafe or unverified requests are reliably routed to human support with clear context.
- **Change 3 — Improved multilingual (`hi`) product query classification (`E09`):** Updated classification handling so Hindi queries about Bridal Glow Kit delivery to Guwahati and COD availability resolve to `product_query` (`language = hi`) instead of defaulting to `other`.

## 5. Failures I could not fix (be honest)

| Email | What goes wrong | Why I think it happens | What I would try next |
|---|---|---|---|
| `E05`, `E08`, `E10`, `E12`, `E15`, `E16`, `E19`, `E21`, `E24` | Classifier falls back to `intent = other`, `confidence = 0.0`, and `action_taken = logged_only` with `"The service is receiving too many requests from you"`. | Rapid sequential API calls spaced ~2–9 seconds apart (`22:50:29`–`22:51:30` in v1; `23:27:28`–`23:29:41` in v2) exceed the LLM provider's per-minute request/concurrency limit. | Enable node retry-on-fail with exponential backoff (e.g., 5s–20s wait) and add an n8n `Wait` node between batch items. |
| `E03`, `E07`, `E09`, `E11`, `E14`, `E18`, `E20`, `E22`, `E23` | Classification succeeds, but reply draft generation fails (`draft_failed`) due to rate-limiting. | Executing multiple LLM calls per email (classification + risk/draft generation) without throttling exhausts the API quota mid-execution. | Consolidate classification and response drafting into a single structured LLM call where appropriate and add a retry queue before flagging `draft_failed`. |
| `E13` | GST invoice request (`accounts@brightdesigns.example`) is logged with `needs_human = FALSE` (`logged_only`). | Routing logic treated `other` intents without explicit risk flags as non-actionable (`needs_human = FALSE`) rather than escalating uncovered administrative requests. | Update routing rules so any `other` query not explicitly answered by `faq.md` (such as GST billing requests) triggers `needs_human = TRUE`.