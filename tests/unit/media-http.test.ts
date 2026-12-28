import {beforeEach, describe, expect, it, vi} from "vitest";
import {AppError} from "@/lib/app-error";
import {MAX_INPUT_BYTES} from "@/server/media/config";
const mocks = vi.hoisted(() => ({admin:vi.fn(), store:vi.fn(), read:vi.fn(), optimize:vi.fn(), remove:vi.fn()}));
vi.mock("@/server/auth/guard", () => ({requireAdmin:mocks.admin}));
vi.mock("@/server/auth/config", () => ({getAuthConfiguration:() => ({origin:"https://academy.example"})}));
vi.mock("@/server/media/optimize", () => ({allowedMime:(mime:string) => mime === "image/png", optimizeImage:mocks.optimize}));
vi.mock("@/server/media/storage", () => ({listMedia:vi.fn(),storeImage:mocks.store,updateAlt:vi.fn(),
  linkImage:vi.fn(),deleteImage:mocks.remove,readImage:mocks.read,getBrand:vi.fn()}));
import {handleMediaCollection,handleMediaItem,handlePublicMedia} from "@/server/media/http";
const origin = "https://academy.example";
function upload(from = origin, approved = "true", length = "3") {
  return new Request(origin + "/api/admin/media", {method:"POST",headers:{origin:from,
    "content-type":"image/png","x-media-approved":approved,"content-length":length},body:new Uint8Array([1,2,3])});
}
beforeEach(() => {vi.clearAllMocks(); mocks.admin.mockResolvedValue({id:"actor"}); mocks.optimize.mockResolvedValue({data:Buffer.from([1]),width:1,height:1}); mocks.store.mockResolvedValue({id:"media"});});
describe("media HTTP boundary", () => {
  it("blocks anonymous uploads and previews", async () => {
    mocks.admin.mockRejectedValue(new AppError("UNAUTHENTICATED"));
    expect((await handleMediaCollection(upload())).status).toBe(401);
    expect((await handleMediaItem(new Request(origin),"id")).status).toBe(401);
    expect(mocks.store).not.toHaveBeenCalled();
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("requires same origin and approval and bounds bytes", async () => {
    expect((await handleMediaCollection(upload("https://evil.example"))).status).toBe(403);
    expect((await handleMediaCollection(upload(origin,"false"))).status).toBe(400);
    expect((await handleMediaCollection(upload(origin,"true",String(MAX_INPUT_BYTES+1)))).status).toBe(400);
    expect(mocks.optimize).not.toHaveBeenCalled();
  });
  it("denies changing the official logo",async () => {
    for (const action of ["attach","detach"]) {
      const req = new Request(origin,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action,target:"logo"})});
      expect((await handleMediaItem(req,"media-id")).status).toBe(403);
    }
  });
  it("uses authenticated actor; returns no-store",async () => {
    const result = await handleMediaCollection(upload());
    expect(result.status).toBe(201);
    expect(mocks.store).toHaveBeenCalledWith("actor",{data:Buffer.from([1]),width:1,height:1});
    expect(result.headers.get("cache-control")).toBe("no-store");
  });
  it("serves only fixed WebP with secure response headers",async () => {
    mocks.read.mockResolvedValue(new Uint8Array([1,2,3]));
    const result = await handlePublicMedia(new Request(origin),"bdc817c3-7899-4e73-82b7-a9f492e9e501");
    expect(result.headers.get("content-type")).toBe("image/webp");
    expect(result.headers.get("x-content-type-options")).toBe("nosniff");
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect((await handlePublicMedia(new Request(origin),"../bad")).status).toBe(400);
  });
});
