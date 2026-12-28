import {describe, expect, it} from "vitest";
import sharp from "sharp";
import { optimizeImage } from "@/server/media/optimize";
import { linkSchema, altSchema, deleteSchema, keySchema } from "@/server/media/schemas";
import { publicImage } from "@/server/media/projection";
import { MAX_OUTPUT_BYTES, MAX_INPUT_BYTES } from "@/server/media/config";
describe("media validation and re-encoding", () => {
  it("converts and resizes genuine raster, preserves transparency and removes metadata", async () => {
    const input = await sharp({create: {width: 2400, height: 1200, channels: 4, background: "#ff550080"}})
      .png().withMetadata().toBuffer();
    const output = await optimizeImage(input, "image/png");
    expect(output.data.length).toBeLessThanOrEqual(MAX_OUTPUT_BYTES);
    expect([output.width, output.height]).toEqual([1920, 960]);
    const meta = await sharp(output.data).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.hasAlpha).toBe(true);
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
  });
  it("accepts actual jpeg and webp", async () => {
    const source = sharp({create: {width: 64, height: 32, channels: 3, background: "#123456"}});
    for (const [buffer, mime] of [[await source.clone().jpeg().toBuffer(), "image/jpeg"],
        [await source.clone().webp().toBuffer(), "image/webp"]] as const) {
      expect((await optimizeImage(buffer, mime)).width).toBe(64);
    }
  });
  it("rejects spoofing, SVG, invalid image and oversized bytes", async () => {
    const png = await sharp({create: {width: 32, height: 32, channels: 3, background: "#123456"}}).png().toBuffer();
    await expect(optimizeImage(png, "image/jpeg")).rejects.toThrow("VALIDATION_ERROR");
    await expect(optimizeImage(Buffer.from("<svg/>"), "image/svg+xml")).rejects.toThrow("VALIDATION_ERROR");
    await expect(optimizeImage(png.subarray(0, 24), "image/png")).rejects.toThrow("VALIDATION_ERROR");
    await expect(optimizeImage(Buffer.alloc(MAX_INPUT_BYTES + 1), "image/png")).rejects.toThrow("VALIDATION_ERROR");
  });
  it("rejects pixel bombs even with a small compressed input", async () => {
    const input = await sharp({create: {width: 4000, height: 4000, channels: 3, background: "#123456"}}).png().toBuffer();
    await expect(optimizeImage(input, "image/png")).rejects.toThrow("VALIDATION_ERROR");
  });
});
describe("media contracts", () => {
  it("validates explicit approval actions, references and opaque UUID", () => {
    expect(linkSchema.safeParse({action:"attach", target:"logo"}).success).toBe(true);
    expect(linkSchema.safeParse({action:"attach", target:"course"}).success).toBe(false);
    expect(linkSchema.safeParse({action:"attach", target:"review",targetId:"review-1"}).success).toBe(true);
    expect(linkSchema.safeParse({action:"attach", target:"review"}).success).toBe(false);
    expect(linkSchema.safeParse({action:"attach", target:"review",targetId:"review-1",slot:"image"}).success).toBe(false);
    expect(linkSchema.safeParse({action:"attach", target:"teacher", targetId:"abc", slot:"image"}).success).toBe(false);
    expect(linkSchema.safeParse({action:"attach", target:"page", targetId:"abc", slot:"../../etc"}).success).toBe(false);
    expect(altSchema.safeParse({action:"alt", altAr:"", altEn:"x"}).success).toBe(false);
    expect(deleteSchema.safeParse({action:"delete", confirmed:false}).success).toBe(false);
    expect(keySchema.safeParse("../image").success).toBe(false);
  });
  it("exposes only approved image descriptors, not storage internals", () => {
    const row = {driver:"database-v1", mimeType:"image/webp", storageKey:"abc", width:100,height:50,
      altAr:"صورة",altEn:"Photo",payload:{mediaId:"x"}};
    expect(publicImage(row,"en")).toEqual({url:"/api/media/abc",width:100,height:50,alt:"Photo"});
    expect(publicImage({...row,payload:null},"ar")).toBeNull();
    expect(publicImage({...row,altEn:null},"ar")).toBeNull();
  });
});
