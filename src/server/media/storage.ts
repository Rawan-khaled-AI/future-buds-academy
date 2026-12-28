import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { AppError } from "@/lib/app-error";
import { getDatabase } from "@/server/database/client";
import type { Prisma } from "@/generated/prisma/client";
import { MEDIA_DRIVER, MEDIA_MIME, MAX_IMAGES, MAX_STORAGE_BYTES, MAX_OUTPUT_BYTES } from "./config";
import { mediaSelect, publicImage } from "./projection";
import type { z } from "zod";
import type { linkSchema } from "./schemas";

const db = getDatabase;
const digest = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
const managed = {driver: MEDIA_DRIVER, mimeType: MEDIA_MIME, payload: {isNot: null}} as const;
const eligible: Prisma.MediaWhereInput = {
  ...managed, altAr: {not: null}, altEn: {not: null},
  OR: [
    {courses: {some: {status: "PUBLISHED", translations: {some: {}},
      subjects: {some: {}, none: {subject: {active: false}}},
      stages: {some: {}, none: {OR: [{stage: {active: false}}, {grades: {some: {grade: {active: false}}}}]}}}}},
    {teachers: {some: {status: "PUBLISHED", translations: {some: {}}}}},
    {testimonials: {some: {status: "PUBLISHED", permissionConfirmed: true, translations: {some: {}}}}},
    {blockReferences: {some: {block: {enabled: true, translations: {some: {}}}}}},
    {logoReferences: {some: {id: 1}}},
  ],
};
async function lock(tx: Prisma.TransactionClient) {
  const result = await tx.$queryRaw<Array<{id: number}>>`SELECT \`id\` FROM \`MediaStorageState\` WHERE \`id\` = 1 FOR UPDATE`;
  if (result.length !== 1) throw new AppError("SERVICE_UNAVAILABLE");
}
const transactionOptions = {isolationLevel: "ReadCommitted" as const, maxWait: 5000, timeout: 15000};
async function audit(tx: Prisma.TransactionClient, actorId: string, action: string, entityId: string) {
  await tx.auditEvent.create({data: {actorId, action, entityType: "media", entityId}});
}
async function usage(tx: Prisma.TransactionClient) {
  const result = await tx.media.aggregate({where: {driver: MEDIA_DRIVER}, _sum: {bytes: true}, _count: {id: true}});
  return {bytes: result._sum.bytes ?? 0, count: result._count.id, maxBytes: MAX_STORAGE_BYTES, maxImages: MAX_IMAGES};
}
export async function listMedia(page: number, limit: number) {
  const client = db();
  const items = await client.media.findMany({where: managed, select: {...mediaSelect,
    _count: {select: {courses: true, teachers: true, testimonials: true, blockReferences: true, logoReferences: true}}},
    orderBy: [{createdAt: "desc"}, {id: "desc"}], skip: (page - 1) * limit, take: limit});
  return {items, total: await client.media.count({where: managed}), usage: await usage(client)};
}
export async function storeImage(actorId: string, image: {data: Buffer; width: number; height: number}) {
  if (!image.data.length || image.data.length > MAX_OUTPUT_BYTES || image.width < 1 || image.height < 1)
    throw new AppError("VALIDATION_ERROR");
  return db().$transaction(async tx => {
    await lock(tx);
    const current = await usage(tx);
    if (current.bytes + image.data.length > MAX_STORAGE_BYTES || current.count >= MAX_IMAGES)
      throw new AppError("CONFLICT");
    const row = await tx.media.create({data: {storageKey: randomUUID(), driver: MEDIA_DRIVER, mimeType: MEDIA_MIME,
      bytes: image.data.length, width: image.width, height: image.height,
      payload: {create: {data: new Uint8Array(image.data), sha256: digest(image.data)}}}, select: mediaSelect});
    await audit(tx, actorId, "MEDIA_UPLOAD", row.id);
    return row;
  }, transactionOptions);
}
export async function updateAlt(actorId: string, id: string, altAr: string, altEn: string) {
  return db().$transaction(async tx => {
    await lock(tx);
    const row = await tx.media.findFirst({where: {id, ...managed}, select: {id: true}});
    if (!row) throw new AppError("NOT_FOUND");
    await tx.media.update({where: {id}, data: {altAr, altEn}});
    await audit(tx, actorId, "MEDIA_ALT", id);
    return {ok: true};
  }, transactionOptions);
}
export async function linkImage(actorId: string, id: string, input: z.infer<typeof linkSchema>) {
  return db().$transaction(async tx => {
    await lock(tx);
    const media = await tx.media.findFirst({where: {id, ...managed}, select: mediaSelect});
    if (!media) throw new AppError("NOT_FOUND");
    const attach = input.action === "attach";
    if (attach && (!media.altAr || !media.altEn)) throw new AppError("VALIDATION_ERROR");
    const next = attach ? id : null;
    if (input.target === "logo") {
      const result = await tx.mediaStorageState.updateMany({where: {id: 1, ...(!attach ? {logoId: id} : {})}, data: {logoId: next}});
      if (!result.count) throw new AppError("CONFLICT");
    } else if (input.target === "course") {
      const result = await tx.course.updateMany({where: {id: input.targetId!, ...(!attach ? {imageId: id} : {})}, data: {imageId: next}});
      if (!result.count) throw new AppError("CONFLICT");
    } else if (input.target === "teacher") {
      const result = await tx.teacher.updateMany({where: {id: input.targetId!, ...(!attach ? {imageId: id} : {})}, data: {imageId: next}});
      if (!result.count) throw new AppError("CONFLICT");
    } else if (input.target === "review") {
      const result = await tx.testimonial.updateMany({where: {id: input.targetId!, ...(!attach ? {imageId: id} : {})}, data: {imageId: next}});
      if (!result.count) throw new AppError("CONFLICT");
    } else {
      const blockId = input.targetId!, slot = input.slot ?? "image";
      if (attach) {
        await tx.mediaReference.upsert({where: {blockId_slot: {blockId, slot}},
          create: {blockId, slot, mediaId: id}, update: {mediaId: id}});
      } else {
        const result = await tx.mediaReference.deleteMany({where: {blockId, slot, mediaId: id}});
        if (!result.count) throw new AppError("CONFLICT");
      }
    }
    await audit(tx, actorId, attach ? "MEDIA_ATTACH" : "MEDIA_DETACH", id);
    return {ok: true};
  }, transactionOptions);
}
export async function deleteImage(actorId: string, id: string) {
  return db().$transaction(async tx => {
    await lock(tx);
    const row = await tx.media.findFirst({where: {id, ...managed}, select: {
      id: true, _count: {select: {courses: true, teachers: true, testimonials: true, blockReferences: true, logoReferences: true}},
    }});
    if (!row) throw new AppError("NOT_FOUND");
    if (Object.values(row._count).some(n => n > 0)) throw new AppError("CONFLICT");
    await tx.media.delete({where: {id}}); // Restrict FKs protect references; payload cascades atomically.
    await audit(tx, actorId, "MEDIA_DELETE", id);
    return {ok: true};
  }, transactionOptions);
}
export async function readImage(key: string, admin = false) {
  const row = await db().media.findFirst({where: admin ? {id: key, ...managed} : {storageKey: key, ...eligible},
    select: {bytes: true, payload: {select: {data: true, sha256: true}}}});
  if (!row?.payload) throw new AppError("NOT_FOUND");
  if (row.bytes !== row.payload.data.byteLength || row.bytes > MAX_OUTPUT_BYTES ||
      digest(row.payload.data) !== row.payload.sha256) throw new AppError("SERVICE_UNAVAILABLE");
  return new Uint8Array(row.payload.data);
}
export async function getBrand(locale: "ar" | "en") {
  const state = await db().mediaStorageState.findUnique({where: {id: 1}, select: {logo: {select: mediaSelect}}});
  return {logo: publicImage(state?.logo ?? null, locale)};
}
