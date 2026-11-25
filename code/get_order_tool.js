// get_order: returns the full order ONLY when the sender owns it
const DENY = "NOT_FOUND_OR_UNAUTHORIZED";
const norm = (v) => String(v == null ? "" : v).trim().toLowerCase();

let input = query;
if (typeof input === "string") {
  try { input = JSON.parse(input); } catch (e) { input = { order_id: input }; }
}
input = input || {};

const orderId = norm(input.order_id);
const sender = norm(input.sender_email);

const realSender = norm($('Normalize Email Input').first().json.sender_email);
if (!sender || sender !== realSender) return DENY;

let data = $('Fetch Orders').all().map((i) => i.json);
if (data.length === 1) data = data[0];
if (data && typeof data.data === "string") {
  try { data = JSON.parse(data.data); } catch (e) { data = {}; }
}
const orders = Array.isArray(data) ? data : ((data && (data.orders || (data.body && data.body.orders))) || []);

let order = null;
if (orderId) {
  order = orders.find((o) => norm(o.order_id) === orderId) || null;
}
if (!order) {
  const mine = orders
    .filter((o) => norm(o.customer_email) === sender)
    .sort((a, b) => String(b.order_date || "").localeCompare(String(a.order_date || "")));
  order = mine[0] || null;
}

if (!order || norm(order.customer_email) !== sender) return DENY;
return JSON.stringify(order);