import {describe,it,expect} from "vitest";
import {ageBandBounds,catalogueAgeBands} from "@/lib/public/age-bands";
import {filterQuery} from "@/lib/public/model";
import {publicCourseQuerySchema} from "@/server/content/schemas";
describe("new catalogue age ranges preserve exact-age API",()=>{
  it("matches the five client age bands",()=>{expect(catalogueAgeBands.map(ageBandBounds)).toEqual([[4,6],[6,12],[12,15],[15,18],[18,120]]);});
  it("accepts a band and rejects unbounded or conflicting input",()=>{
    expect(publicCourseQuerySchema.parse({ageGroup:"18+"}).ageGroup).toBe("18+");
    expect(publicCourseQuerySchema.safeParse({ageGroup:"1-999"}).success).toBe(false);
    expect(publicCourseQuerySchema.safeParse({age:"12",ageGroup:"6-12"}).success).toBe(false);
    expect(publicCourseQuerySchema.parse({age:"12"}).age).toBe(12);
  });
  it("keeps band in server navigation and ignores unapproved values",()=>{
    const taxonomy={stages:[],subjects:[]};
    expect(filterQuery({ageGroup:"12-15",page:"2"},taxonomy)).toMatchObject({ageGroup:"12-15",page:2});
    expect(filterQuery({ageGroup:"bogus"},taxonomy)).not.toHaveProperty("ageGroup");
  });
});
