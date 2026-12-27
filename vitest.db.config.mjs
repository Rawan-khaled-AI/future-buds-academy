import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Real local database tests remain separate from npm test.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/helpers/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Both suites use the same disposable database; keep pool usage bounded.
    fileParallelism: false,
  },
});
