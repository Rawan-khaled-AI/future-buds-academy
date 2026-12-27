import { describe, expect, it, vi } from "vitest";
import { checkDatabaseReadiness } from "@/server/database/readiness";
import { GET } from "@/app/api/ready/route";

vi.mock("@/server/database/readiness", () => ({
  checkDatabaseReadiness: vi.fn(),
}));

describe("readiness route", () => {
  it.each([[true, 200, "ready"], [false, 503, "unavailable"]] as const)(
    "returns %s safely", async (ready, status, label) => {
      vi.mocked(checkDatabaseReadiness).mockResolvedValue(ready);
      const response = await GET();
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-robots-tag")).toContain("noindex");
      expect(await response.json()).toEqual({ status: label });
    },
  );
});
