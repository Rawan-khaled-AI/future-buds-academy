import type { Locale } from "./sections";
import { t } from "./sections";

export class AdminApiError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
export async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  // Only same-origin endpoints. No client token, cross-origin URL, or persistent PII.
  if (!path.startsWith("/api/") || path.startsWith("//")) throw new AdminApiError(400,"VALIDATION_ERROR");
  const response = await fetch(path, {...options, credentials:"same-origin", cache:"no-store", redirect:"error"});
  const value = await response.json().catch(() => null) as {error?:{code?:string}} | null;
  if (!response.ok) throw new AdminApiError(response.status, value?.error?.code ?? "INTERNAL_ERROR");
  return value as T;
}
export function sendJson<T>(path: string, body: unknown, method = "POST") {
  return adminRequest<T>(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
}
export function errorMessage(error: unknown, locale: Locale) {
  const code = error instanceof AdminApiError ? error.code : "NETWORK";
  const messages: Record<string,[string,string]> = {
    UNAUTHENTICATED:["انتهت الجلسة أو بيانات الدخول غير صحيحة.","Session expired or sign-in details are incorrect."],
    VALIDATION_ERROR:["راجعي الحقول المطلوبة والقيم والعلاقات المختارة.","Check the required fields, values and selected relationships."],
    CONFLICT:["تعذر الحفظ بسبب تعارض أو ارتباط موجود. راجعي البيانات وحاولي مرة أخرى.","A conflict or existing reference prevented saving. Review the data and try again."],
    FORBIDDEN:["العملية غير مسموح بها.","This operation is not permitted."],
    NOT_FOUND:["العنصر غير موجود أو لم يعد متاحًا.","The item is no longer available."],
    RATE_LIMITED:["محاولات كثيرة. انتظري قليلًا ثم حاولي مرة أخرى.","Too many attempts. Wait and try again."],
    SERVICE_UNAVAILABLE:["الخدمة غير متاحة مؤقتًا. حاولي لاحقًا.","Service temporarily unavailable. Try again later."],
    INTERNAL_ERROR:["تعذر إتمام العملية. حاولي لاحقًا.","Unable to complete the operation. Try again later."],
    NETWORK:["تعذر الاتصال. تحققي من الشبكة وحاولي مرة أخرى.","Connection failed. Check your network and retry."],
  };
  const pair = messages[code] ?? messages.INTERNAL_ERROR;
  return t(locale,pair[0],pair[1]);
}
export type Row = Record<string,unknown>;
export type ListResult = {items:Row[];total:number};
export const str = (value: unknown) => typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
export const obj = (value: unknown): Row => value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
export const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(obj) : [];
export function translated(row: Row, locale: Locale) { return rows(row.translations).find(v => v.locale === locale) ?? {}; }
export function nameOf(row: Row, locale: Locale) {
  const translation = translated(row,locale);
  return str(translation.title || translation.name || translation.heading || translation.text ||
    row[locale === "ar" ? "nameAr" : "nameEn"] || row.platform || row.blockKey || row.approvedFirstName || row.id);
}
export function whatsappUrl(value: unknown): string | null {
  try {
    const url = new URL(str(value));
    return url.origin === "https://wa.me" && /^\/[1-9]\d{7,14}$/.test(url.pathname) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
