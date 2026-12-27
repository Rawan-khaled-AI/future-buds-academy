import "server-only";

/** A deliberately server-only runtime setting. Missing/invalid disables chat. */
export function parseAcademyWhatsApp(value: string | undefined): string | null {
  return typeof value === "string" && /^\+[1-9]\d{7,14}$/.test(value.trim()) ? value.trim() : null;
}
export function academyWhatsAppPhone() {
  return parseAcademyWhatsApp(process.env.ACADEMY_WHATSAPP_PHONE);
}
