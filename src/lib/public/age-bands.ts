// Catalogue age bands match the client's stage ranges; registration's existing
// non-overlapping consent age-group enum is deliberately unchanged.
export const catalogueAgeBands=["4-6","6-12","12-15","15-18","18+"] as const;
export type CatalogueAgeBand=typeof catalogueAgeBands[number];
const bounds:Record<CatalogueAgeBand,readonly [number,number]>={"4-6":[4,6],"6-12":[6,12],"12-15":[12,15],"15-18":[15,18],"18+":[18,120]};
export const isCatalogueAgeBand=(value:string):value is CatalogueAgeBand=>(catalogueAgeBands as readonly string[]).includes(value);
export const ageBandBounds=(value:CatalogueAgeBand)=>bounds[value];
