// Widths reflect the approved, existing WebP originals. Pre-generated renditions
// avoid on-demand optimizer work on shared hosting and keep the same artwork.
const widths:Readonly<Record<string,number>>={
  "hero.webp":1400,"foundation.webp":1400,"boy.webp":800,"girl.webp":800,
  "secondary.webp":1100,"teen.webp":800,"university.webp":1100,
  "mentorship.webp":840,"window.webp":1450,
};
export function brandArtSrcSet(file:string):string|undefined{
  const width=widths[file];
  if(!width)return undefined;
  return [...[480,800,1120].filter(n=>n<width).map(n=>"/brand/responsive/"+file.replace(".webp","-"+n+".webp")+" "+n+"w"),"/brand/"+file+" "+width+"w"].join(", ");
}
