import { defineConfig } from "vitest/config";

// Real local database tests are intentionally isolated from npm test.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/database.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
