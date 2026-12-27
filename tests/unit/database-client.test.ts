import { describe, expect, it, vi } from "vitest";

describe("database client lifecycle", () => {
  it("does not require runtime secrets at import, and lazily reuses the client", async () => {
    vi.stubEnv("DATABASE_URL", undefined);
    vi.stubEnv("DATABASE_TLS", undefined);
    let client: Awaited<ReturnType<typeof import("@/server/database/client")["getDatabase"]>> | undefined;
    try {
      const { getDatabase } = await import("@/server/database/client");
      expect(() => getDatabase()).toThrow("Invalid database configuration");

      // The real Prisma constructor can be exercised without contacting a DB.
      vi.stubEnv("DATABASE_URL", "mysql://example:fake@127.0.0.1:3307/future_buds_dev");
      client = getDatabase();
      expect(getDatabase()).toBe(client);
    } finally {
      if (client) await client.$disconnect();
      vi.unstubAllEnvs();
    }
  });
});
