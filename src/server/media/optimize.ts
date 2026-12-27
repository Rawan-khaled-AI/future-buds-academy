import "server-only";
import sharp from "sharp";
import { AppError } from "@/lib/app-error";
import { MAX_INPUT_BYTES, MAX_OUTPUT_BYTES, MAX_PIXELS } from "./config";

const types = {"image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp"} as const;
export function allowedMime(mime: string): mime is keyof typeof types {
  return Object.hasOwn(types, mime);
}
function signature(data: Buffer, mime: keyof typeof types) {
  if (mime === "image/jpeg") return data.length >= 3 && data[0] === 255 && data[1] === 216 && data[2] === 255;
  if (mime === "image/png") return data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP";
}

export async function optimizeImage(data: Buffer, mime: string) {
  if (!allowedMime(mime) || data.length === 0 || data.length > MAX_INPUT_BYTES || !signature(data, mime))
    throw new AppError("VALIDATION_ERROR");
  try {
    const options = {limitInputPixels: MAX_PIXELS, failOn: "warning" as const, animated: false};
    const meta = await sharp(data, options).metadata();
    if (meta.format !== types[mime] || !meta.width || !meta.height || meta.width * meta.height > MAX_PIXELS ||
        meta.width > 6000 || meta.height > 6000 || (meta.pages ?? 1) > 1) throw new Error("Invalid dimensions or image");
    for (const [size, quality] of [[1920, 82], [1600, 72], [1200, 62]]) {
      const {data: bytes, info} = await sharp(data, options).rotate()
        .resize({width: size, height: size, fit: "inside", withoutEnlargement: true})
        .webp({quality, effort: 3}).timeout({seconds: 10}).toBuffer({resolveWithObject: true});
      // Re-encoding excludes original EXIF/GPS/ICC/comments; alpha is preserved.
      if (bytes.length <= MAX_OUTPUT_BYTES) return {data: bytes, width: info.width, height: info.height};
    }
  } catch {
    throw new AppError("VALIDATION_ERROR");
  }
  throw new AppError("VALIDATION_ERROR");
}
