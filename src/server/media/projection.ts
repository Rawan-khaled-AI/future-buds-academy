import { MEDIA_DRIVER, MEDIA_MIME } from "./config";

export const mediaSelect = {
  id: true, driver: true, storageKey: true, mimeType: true, width: true, height: true, bytes: true,
  altAr: true, altEn: true, createdAt: true, payload: {select: {mediaId: true}},
} as const;
type MediaDescriptor = {
  driver: string; storageKey: string; mimeType: string; width: number; height: number;
  altAr: string | null; altEn: string | null; payload: {mediaId: string} | null;
};
export function publicImage(row: MediaDescriptor | null, locale: "ar" | "en") {
  if (!row || row.driver !== MEDIA_DRIVER || row.mimeType !== MEDIA_MIME || !row.payload || !row.altAr || !row.altEn) return null;
  return {url: "/api/media/" + row.storageKey, width: row.width, height: row.height,
    alt: locale === "ar" ? row.altAr : row.altEn};
}
