import { z } from "zod";
import { idSchema } from "@/server/content/schemas";
export const keySchema = z.uuid();
const alt = z.string().trim().min(1).max(250);
export const altSchema = z.object({action: z.literal("alt"), altAr: alt, altEn: alt}).strict();
export const deleteSchema = z.object({action: z.literal("delete"), confirmed: z.literal(true)}).strict();
export const linkSchema = z.object({
  action: z.enum(["attach", "detach"]),
  target: z.enum(["course", "teacher", "review", "page", "logo"]),
  targetId: idSchema.optional(),
  slot: z.enum(["image", "gallery-1", "gallery-2", "gallery-3", "gallery-4", "gallery-5", "gallery-6"]).optional(),
}).strict().refine(v => v.target === "logo" ? !v.targetId && !v.slot : !!v.targetId && (v.target === "page" || !v.slot));
export const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict();
