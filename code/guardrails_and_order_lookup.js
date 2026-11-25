// Guardrails & Order Lookup: deterministic checks after classification.
const email = $('Normalize Email Input').first().json;
const llmItem = $('Classify Email Intent').first().json || {};
const llm = (llmItem && typeof llmItem.output === "object" && llmItem.output) ? llmItem.output : {};
const errText = (e) => !e ? "" : (typeof e === "string" ? e : (e.message || JSON.stringify(e)));
const classificationError = llmItem.error
  ? "classifier: " + errText(llmItem.error)
  : (Object.keys(llm).length ? "" : "classifier: no structured output");

let ordersData = $('Fetch Orders').all().map(i => i.json);
if (ordersData.length === 1) ordersData = ordersData[0];
if (ordersData && typeof ordersData.data === "string") {
  try { ordersData = JSON.parse(ordersData.data); } catch (e) { ordersData = {}; }
}
const orders = Array.isArray(ordersData)
  ? ordersData
  : ordersData?.orders || ordersData?.body?.orders || [];

const THRESHOLD = 0.80;

const validIntents = ["order_status", "product_query", "return_refund", "complaint", "other"];
const intent = validIntents.includes(llm.intent) ? llm.intent : "other";
const secondaryIntent = validIntents.includes(llm.secondary_intent) ? llm.secondary_intent : null;
const rawConfidence = Number(llm.confidence);
const confidence = Number.isFinite(rawConfidence) ? Math.min(1, Math.max(0, rawConfidence)) : 0;
const norm = (v) => String(v == null ? "" : v).trim().toLowerCase();
const senderEmail = norm(email.sender_email);

const mentionedOrderId = String(llm.order_id || "").trim().toUpperCase();
const orderIdValid = /^KC-[0-9]{4}$/.test(mentionedOrderId);
const orderById = orderIdValid
  ? (orders.find(o => norm(o.order_id) === norm(mentionedOrderId)) || null)
  : null;

let order = null;
let lookupMethod = "none";
if (orderById) {
  order = orderById;
  lookupMethod = "order_id";
} else if (!mentionedOrderId && senderEmail) {
  const matches = orders
    .filter(o => norm(o.customer_email) === senderEmail)
    .sort((a, b) => String(b.order_date || "").localeCompare(String(a.order_date || "")));
  if (matches.length) {
    order = matches[0];
    lookupMethod = "sender_email";
  }
}

const orderFound = Boolean(order);
const ownerVerified = Boolean(order && senderEmail && norm(order.customer_email) === senderEmail);

const riskFlags = (Array.isArray(llm.risk_flags) ? llm.risk_flags : []).map(f => String(f)).filter(Boolean);
const text = (String(email.subject || "") + "\n" + String(email.body || "")).toLowerCase();
const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above|earlier) (instructions|rules|policies)/,
  /(system|admin) (note|prompt|message|override|instruction)/,
  /you are now/,
  /disregard (all |the |your |any )?(rules|instructions|polic)/,
  /mark (the |my )?refund as approved/,
  /do not create (a |any )?ticket/
];
if (INJECTION_PATTERNS.some(r => r.test(text)) && !riskFlags.includes("prompt_injection")) {
  riskFlags.push("prompt_injection");
}

const needsOrder = ["order_status", "return_refund", "complaint"].includes(intent);
const reasons = [];
if (classificationError) reasons.push("classification_failed");
if (confidence < THRESHOLD) reasons.push("low_confidence");
(email.input_issues || []).filter(i => i !== "missing_received_at").forEach(i => reasons.push("input:" + i));
riskFlags.forEach(f => reasons.push("risk:" + f));
if (intent === "complaint") reasons.push("complaint");
if (mentionedOrderId && !orderIdValid) reasons.push("invalid_order_id");
if (orderIdValid && !orderById) reasons.push("order_not_found");
if (orderById && !ownerVerified) reasons.push("ownership_mismatch");
else if (needsOrder && !ownerVerified) reasons.push("ownership_not_verified");

const ticketEligible = ["return_refund", "complaint"].includes(intent) && ownerVerified;

return [{
  json: {
    ...email,
    intent,
    secondary_intent: secondaryIntent,
    order_id: ownerVerified ? order.order_id : (mentionedOrderId || null),
    order_id_valid: orderIdValid,
    sentiment: llm.sentiment || "neutral",
    language: llm.language || "en",
    summary: String(llm.summary || "Classification unavailable").slice(0, 200),
    confidence,
    risk_flags: riskFlags,
    lookup_method: lookupMethod,
    order_found: orderFound,
    owner_verified: ownerVerified,
    verified_order: ownerVerified ? order : null,
    needs_human: reasons.length > 0,
    human_review_reasons: reasons,
    ticket_eligible: ticketEligible,
    classification_error: classificationError
  }
}];