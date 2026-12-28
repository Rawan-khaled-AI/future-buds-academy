// Offline asset processing: keep the approved originals; only generate smaller
// responsive WebP renditions. No database or runtime image service is used.
import { mkdir, stat } from "node:fs/promises";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
const files=["hero.webp","foundation.webp","boy.webp","girl.webp","secondary.webp","teen.webp","university.webp","mentorship.webp","window.webp"];
const base=new URL("../public/brand/",import.meta.url);
await mkdir(new URL("responsive/",base),{recursive:true});
for(const file of files){
  const source=new URL(file,base);
  const {width}=await sharp(fileURLToPath(source)).metadata();
  for(const size of [480,800,1120].filter(n=>n<width)){
    const target=new URL("responsive/"+file.replace(".webp","-"+size+".webp"),base);
    await sharp(fileURLToPath(source)).resize({width:size,withoutEnlargement:true}).webp({quality:80,effort:5}).toFile(fileURLToPath(target));
    console.log(file,size,(await stat(target)).size);
  }
}
