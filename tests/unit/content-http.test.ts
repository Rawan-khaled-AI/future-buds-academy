import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/app-error";
import { handleAdminContent, handlePublicContent } from "@/server/content/http";

const calls = vi.hoisted(() => ({ requireAdmin: vi.fn(), save: vi.fn(), teacherAction: vi.fn(), list: vi.fn(), publicCourses: vi.fn() }));
vi.mock("@/server/auth/guard", () => ({ requireAdmin: calls.requireAdmin }));
vi.mock("@/server/auth/config", () => ({ getAuthConfiguration: () => ({ origin: "https://academy.example" }) }));
vi.mock("@/server/content/admin", () => ({ saveAdminContent: calls.save, listAdminContent: calls.list, changeTeacherPublication: calls.teacherAction }));
vi.mock("@/server/content/public", () => ({
  getPublicTaxonomy: vi.fn(), listPublicCourses: calls.publicCourses, listPublicTeachers: vi.fn(),
  listPublicReviews: vi.fn(), listPublicPage: vi.fn(), getPublicContact: vi.fn(),
}));

const base = "https://academy.example";
const post = (origin = base, body: unknown = {}) => new Request(base + "/api/admin/content/courses", {
  method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
});
beforeEach(() => {
  for (const mock of Object.values(calls)) mock.mockReset();
  calls.requireAdmin.mockResolvedValue({ id: "verified-admin" });
  calls.save.mockResolvedValue({ id: "saved" });
  calls.teacherAction.mockResolvedValue({ id: "teacher-1" });
  calls.publicCourses.mockResolvedValue({ items: [], total: 0 });
});
const patch = (resource = "teachers", origin = base, id = "teacher-1", body: unknown = {action:"delete",confirmed:true}) =>
  new Request(base + "/api/admin/content/" + resource + (id ? "?id=" + id : ""), {
    method: "PATCH", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
  });
describe("content API boundary", () => {
  it("limits lifecycle changes to authorized same-origin teacher requests with a valid ID", async () => {
    calls.requireAdmin.mockRejectedValueOnce(new AppError("UNAUTHENTICATED"));
    expect((await handleAdminContent(patch(), "teachers")).status).toBe(401);
    expect((await handleAdminContent(patch("teachers", "https://attacker.example"), "teachers")).status).toBe(403);
    expect((await handleAdminContent(patch("courses"), "courses")).status).toBe(403);
    expect((await handleAdminContent(patch("teachers", base, ""), "teachers")).status).toBe(400);
    expect(calls.teacherAction).not.toHaveBeenCalled();
    expect((await handleAdminContent(patch(), "teachers")).status).toBe(200);
    expect(calls.teacherAction).toHaveBeenCalledWith("verified-admin", "teacher-1", {action:"delete",confirmed:true});
    expect(calls.save).not.toHaveBeenCalled();
  });
  it("never invokes a private read or write without authentication", async () => {
    calls.requireAdmin.mockRejectedValue(new AppError("UNAUTHENTICATED"));
    expect((await handleAdminContent(post(), "courses")).status).toBe(401);
    expect((await handleAdminContent(new Request(base), "courses")).status).toBe(401);
    expect(calls.save).not.toHaveBeenCalled();
    expect(calls.list).not.toHaveBeenCalled();
  });
  it("denies cross-origin mutations", async () => {
    expect((await handleAdminContent(post("https://attacker.example"), "courses")).status).toBe(403);
    expect(calls.save).not.toHaveBeenCalled();
  });
  it("derives the actor exclusively from the validated session", async () => {
    const result = await handleAdminContent(post(base, { title: "Test" }), "courses");
    expect(result.status).toBe(201);
    expect(calls.save).toHaveBeenCalledWith("verified-admin", "courses", undefined, { title: "Test" });
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(result.headers.get("x-robots-tag")).toContain("noindex");
  });
  it("bounds request bodies before mutations", async () => {
    expect((await handleAdminContent(post(base, { text: "x".repeat(140000) }), "courses")).status).toBe(400);
    expect(calls.save).not.toHaveBeenCalled();
  });
  it("rejects duplicate query parameters and unknown resources", async () => {
    expect((await handlePublicContent(new Request(base + "?page=1&page=2"), "courses")).status).toBe(400);
    expect((await handlePublicContent(new Request(base), "registrations")).status).toBe(404);
    expect(calls.publicCourses).not.toHaveBeenCalled();
  });
  it("returns 404 for an unpublished or missing course slug", async () => {
    expect((await handlePublicContent(new Request(base + "?slug=missing"), "courses")).status).toBe(404);
  });
});
