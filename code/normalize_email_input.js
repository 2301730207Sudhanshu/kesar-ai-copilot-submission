// Normalize Email Input: map the webhook payload to one clean email record.
// Accepts the dataset shape (id, from: {name, email}) and the flat shape (email_id, sender_email).
// Missing or malformed fields are flagged in input_issues instead of failing the run.
const raw = $input.first().json || {};
const email = (raw.body && typeof raw.body === "object" && !Array.isArray(raw.body)) ? raw.body : raw;
const str = (v) => (v == null ? "" : String(v)).trim();

const fromField = email.from;
const fromEmail = (fromField && typeof fromField === "object") ? fromField.email : fromField;
const senderEmail = str(fromEmail || email.sender_email).toLowerCase();
const emailId = str(email.id || email.email_id);
const receivedAt = str(email.received_at);
const subject = str(email.subject);
const body = str(email.body);

const issues = [];
if (!emailId) issues.push("missing_email_id");
if (!senderEmail) issues.push("missing_sender_email");
else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) issues.push("invalid_sender_email");
if (!receivedAt) issues.push("missing_received_at");
if (!subject && !body) issues.push("empty_subject_and_body");
else if (!body) issues.push("empty_body");

return [{
  json: {
    scenario_today: "2026-11-20",
    email_id: emailId || "EMAIL-" + Date.now(),
    received_at: receivedAt || "2026-11-20T10:00:00Z",
    sender_email: senderEmail,
    subject,
    body,
    input_issues: issues,
  },
}];