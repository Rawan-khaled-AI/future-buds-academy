import { afterAll, describe, expect, it } from "vitest";
import { getDatabaseConfiguration } from "@/server/database/config";
import { getDatabase } from "@/server/database/client";
import { GET } from "@/app/api/ready/route";

const config = getDatabaseConfiguration();
if (process.env.FUTURE_BUDS_DB_TEST_TARGET !== "mariadb" ||
    config.host !== "127.0.0.1" || config.port !== 3307 ||
    config.database !== "future_buds_dev" || config.user !== "future_buds_app" ||
    config.ssl) {
  throw new Error("Refusing to run database client tests against a non-local database.");
}

afterAll(async () => { await getDatabase().$disconnect(); });

describe("application database client", () => {
  it("reuses a single client and connects to MariaDB", async () => {
    const client = getDatabase();
    expect(getDatabase()).toBe(client);
    const rows = await client.$queryRaw<{ version: string }[]>`SELECT VERSION() AS version`;
    expect(rows[0]?.version.toLowerCase()).toContain("mariadb");
    // Exercise the generated model against the real migrated schema.
    expect(await client.educationStage.count()).toBeGreaterThanOrEqual(0);
  });

  it("returns healthy readiness through the actual application client", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ready" });
  });
});
