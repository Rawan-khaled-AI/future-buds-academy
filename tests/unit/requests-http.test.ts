import {beforeEach, describe, expect, it, vi} from "vitest";
import {AppError} from "@/lib/app-error";
const mocks = vi.hoisted(() => ({admin: vi.fn(), register: vi.fn(), inquiry: vi.fn(), list: vi.fn(), mutate: vi.fn()}));
vi.mock("@/server/auth/guard", () => ({requireAdmin: mocks.admin}));
vi.mock("@/server/auth/config", () => ({getAuthConfiguration: () => ({origin: "https://academy.example"})}));
vi.mock("@/server/requests/public", () => ({
  currentPrivacy: vi.fn(), publicWhatsApp: vi.fn(), submitRegistration: mocks.register, submitInquiry: mocks.inquiry,
}));
vi.mock("@/server/requests/admin", () => ({
  listRequests: mocks.list, mutateRequest: mocks.mutate, overview: vi.fn(), listTemplates: vi.fn(),
  saveTemplate: vi.fn(), listPolicies: vi.fn(), publishPolicy: vi.fn(),
}));
import {handlePublicRequest, handleAdminRequest} from "@/server/requests/http";
const body = {requestToken: "bdc817c3-7899-4e73-82b7-a9f492e9e501", locale: "en", name: "Synthetic",
  topic: "Question", message: "Example", phone: "+12025550123"};
function post(data: unknown, origin = "https://academy.example", query = "") {
  return new Request("https://academy.example/api/public/requests/inquiries" + query, {
    method: "POST", headers: {origin, "content-type": "application/json"}, body: JSON.stringify(data),
  });
}
beforeEach(() => {vi.clearAllMocks(); mocks.admin.mockResolvedValue({id: "admin"}); mocks.inquiry.mockResolvedValue(undefined);});
describe("request routes", () => {
  it("denies authenticated changes to fixed policies and templates", async () => {
    for (const resource of ["privacy","templates"]) {
      expect((await handleAdminRequest(post({}),resource)).status).toBe(403);
    }
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("returns only acknowledgment, no cache", async () => {
    const res = await handlePublicRequest(post(body), "inquiries");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ok: true});
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(mocks.inquiry).toHaveBeenCalledTimes(1);
  });
  it("rejects missing or invalid contact phones before either write service runs", async () => {
    const registration={requestToken:body.requestToken,locale:"en",studentName:"Synthetic",ageYears:10,stageId:"stage",gradeId:"grade",whatsappPhone:"+12025550123",consentVersion:"v1",consentActor:"GUARDIAN",consentAccepted:true};
    for(const phone of [undefined,null,"","123"]){
      expect((await handlePublicRequest(post({...body,phone,whatsappPhone:"+12025550123"}),"inquiries")).status).toBe(400);
      expect((await handlePublicRequest(post({...registration,guardianPhone:phone}),"registrations")).status).toBe(400);
    }
    expect(mocks.inquiry).not.toHaveBeenCalled();
    expect(mocks.register).not.toHaveBeenCalled();
  });
  it("rejects foreign origin and data in query", async () => {
    expect((await handlePublicRequest(post(body, "https://evil.example"), "inquiries")).status).toBe(403);
    expect((await handlePublicRequest(post(body, undefined, "?extra=1"), "inquiries")).status).toBe(400);
    expect(mocks.inquiry).not.toHaveBeenCalled();
  });
  it("rejects excessive request bodies", async () => {
    expect((await handlePublicRequest(post({...body, message: "x".repeat(33000)}), "inquiries")).status).toBe(400);
    expect(mocks.inquiry).not.toHaveBeenCalled();
  });
  it("blocks anonymous admin and private public GET", async () => {
    mocks.admin.mockRejectedValueOnce(new AppError("UNAUTHENTICATED"));
    const request = new Request("https://academy.example/api/admin/requests/inquiries");
    expect((await handleAdminRequest(request, "inquiries")).status).toBe(401);
    expect((await handlePublicRequest(request, "inquiries")).status).toBe(404);
    expect(mocks.list).not.toHaveBeenCalled();
  });
  it("provides retry header and no PII for rate limits", async () => {
    mocks.inquiry.mockRejectedValueOnce(new AppError("RATE_LIMITED"));
    const res = await handlePublicRequest(post(body), "inquiries");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("600");
    expect(await res.text()).not.toContain(body.name);
  });
});
