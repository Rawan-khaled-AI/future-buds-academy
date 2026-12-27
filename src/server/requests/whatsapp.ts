import { phoneSchema, validTemplate, type Purpose } from "./schemas";

export function buildWhatsAppLink(phone: string, text: string): string | null {
  if (!phoneSchema.safeParse(phone).success || !text.trim() || text.length > 4000) return null;
  try { return "https://wa.me/" + phone.slice(1) + "?text=" + encodeURIComponent(text); } catch { return null; }
}

export function renderTemplate(purpose: Purpose, content: string, values: Record<string, string | null>, locale: "ar" | "en") {
  if (!validTemplate(purpose, content)) return null;
  // Neutral missing-context wording, not a fabricated course or grade.
  const fallback = locale === "ar" ? "غير محدد بعد" : "Not specified yet";
  const rendered = content.replace(/\{([A-Za-z]+)\}/g, (_, key: string) => values[key] || fallback);
  return rendered.length <= 4000 ? rendered : null;
}
