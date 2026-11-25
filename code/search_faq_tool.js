// search_faq: returns matching FAQ sections verbatim, or FAQ_NOT_FOUND
const NONE = "FAQ_NOT_FOUND";
let q = query;
if (q && typeof q === "object") q = q.query || "";
q = String(q || "").toLowerCase();

const faqItem = $('Fetch FAQ').first().json;
const faq = String((faqItem && (faqItem.data || faqItem.body)) || "");
if (!faq.trim() || !q.trim()) return NONE;

const STOP = ["the","and","for","are","you","your","can","does","what","how","with","have","this","that","from","about","there","will","when","which","who","why","is","it","my","do","of","to","in","on","a","an","or","i","me","we","our"];
const words = q.replace(/[^a-z0-9\u0900-\u097f\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && STOP.indexOf(w) === -1);
if (!words.length) return NONE;

const sections = faq.split(/\n(?=## )/).map((s) => s.trim()).filter(Boolean);
const scored = sections.map((s) => {
  const text = s.toLowerCase();
  let score = 0;
  for (const w of words) {
    const stem = w.length > 5 ? w.slice(0, w.length - 2) : w;
    if (text.indexOf(stem) !== -1) score += 1;
  }
  return { s, score };
}).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

if (!scored.length) return NONE;
return scored.slice(0, 2).map((x) => x.s).join("\n\n---\n\n");