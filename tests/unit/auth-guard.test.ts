import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/server/auth/guard";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), findUnique: vi.fn() }));
vi.mock("@/server/auth/auth", () => ({ getAuth: () => ({ api: { getSession: mocks.getSession } }) }));
vi.mock("@/server/database/client", () => ({ getDatabase: () => ({ user: { findUnique: mocks.findUnique } }) }));

beforeEach(() => { mocks.getSession.mockReset(); mocks.findUnique.mockReset(); });

describe("server-side admin guard", () => {
  it("rejects an absent session", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(requireAdmin(new Headers())).rejects.toThrow("UNAUTHENTICATED");
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("rejects an inactive administrator even with a valid session", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "synthetic", isActive: true } });
    mocks.findUnique.mockResolvedValue({ id: "synthetic", isActive: false });
    await expect(requireAdmin(new Headers())).rejects.toThrow("UNAUTHENTICATED");
  });

  it("returns only server-selected active admin identity", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "synthetic" } });
    mocks.findUnique.mockResolvedValue({ id: "synthetic", name: "Test", isActive: true });
    await expect(requireAdmin(new Headers())).resolves.toEqual({ id: "synthetic", name: "Test" });
    expect(mocks.getSession).toHaveBeenCalledWith({
      headers: expect.any(Headers), query: { disableCookieCache: true },
    });
  });
});
