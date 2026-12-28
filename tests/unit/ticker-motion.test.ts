import {describe,expect,it} from "vitest";
import {advanceTicker} from "@/lib/public/ticker-motion";
describe("continuous ticker position",()=>{
  it("moves both ways at the requested fractional speed",()=>{
    expect(advanceTicker(15,1,100,0.75)).toEqual({position:15.75,direction:1});
    expect(advanceTicker(15,-1,100,0.75)).toEqual({position:14.25,direction:-1});
  });
  it("reflects at both ends without jumping or exceeding bounds",()=>{
    expect(advanceTicker(98,1,100,5)).toEqual({position:97,direction:-1});
    expect(advanceTicker(2,-1,100,5)).toEqual({position:3,direction:1});
    expect(advanceTicker(0,1,5,22)).toEqual({position:2,direction:1});
  });
  it("keeps a non-overflowing strip still",()=>{
    expect(advanceTicker(0,1,0,50).position).toBe(0);
  });
});
