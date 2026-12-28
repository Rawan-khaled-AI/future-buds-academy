import {describe,it,expect} from "vitest";
import {statSync} from "node:fs";
import sharp from "sharp";
import {brandArtSrcSet} from "@/lib/public/brand-art";
const files=["hero.webp","foundation.webp","boy.webp","girl.webp","secondary.webp","teen.webp","university.webp","mentorship.webp","window.webp"];

describe("responsive approved brand artwork",()=>{
  it.each(files)("has valid smaller responsive alternatives for %s",async file=>{
    const srcset=brandArtSrcSet(file)!;
    const candidates=srcset.split(", ").map(value=>value.split(" "));
    const original="public/brand/"+file;
    const originalSize=statSync(original).size;
    const originalWidth=(await sharp(original).metadata()).width;
    expect(candidates[0][1]).toBe("480w");
    expect(candidates.at(-1)).toEqual(["/brand/"+file,originalWidth+"w"]);
    for(const [url,descriptor] of candidates){
      const path="public"+url;
      const dimensions=await sharp(path).metadata();
      expect(dimensions.width+"w").toBe(descriptor);
      expect(dimensions.format).toBe("webp");
      if(path!==original)expect(statSync(path).size).toBeLessThan(originalSize);
    }
  });
  it("does not generate variants for database or unknown images",()=>{
    expect(brandArtSrcSet("/api/media/example")).toBeUndefined();
    expect(brandArtSrcSet("logo.webp")).toBeUndefined();
  });
});
