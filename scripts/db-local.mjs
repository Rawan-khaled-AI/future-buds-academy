// Explicit MariaDB local-only operations. No production targets/destructive commands.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const [command] = process.argv.slice(2);
if (!["status", "deploy", "test"].includes(command)) {
  console.error("Usage: node scripts/db-local.mjs status|deploy|test");
  process.exit(1);
}
let configuration;
let url;
try {
  configuration = parse(readFileSync(".env"));
  url = new URL(configuration.DATABASE_URL);
  if (url.protocol !== "mysql:" || url.hostname !== "127.0.0.1" ||
      url.port !== "3307" || url.pathname !== "/future_buds_dev" ||
      decodeURIComponent(url.username) !== "future_buds_app" || !url.password ||
      url.search || url.hash) throw new Error("Invalid target");
} catch {
  console.error("Local database configuration is missing or invalid. Refusing to run.");
  process.exit(1);
}

// Verify the actual connected engine before running even the migration.
let prisma;
try {
  const { PrismaClient } = await import("../src/generated/prisma/client.ts");
  prisma = new PrismaClient({
    adapter: new PrismaMariaDb({
      host: url.hostname, port: Number(url.port),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: "future_buds_dev", connectionLimit: 1, connectTimeout: 5000,
      timezone: "Z",
    }),
  });
  const result = await prisma.$queryRaw`SELECT VERSION() AS version`;
  if (!String(result[0]?.version).toLowerCase().includes("mariadb")) {
    console.error("Connected engine is not MariaDB. Refusing to run.");
    process.exitCode = 1;
  }
} catch {
  console.error("MariaDB preflight failed. Start the container and run npm run db:generate.");
  process.exitCode = 1;
} finally {
  if (prisma) await prisma.$disconnect();
}
if (process.exitCode) process.exit(process.exitCode);

const environment = {
  ...process.env,
  DATABASE_URL: configuration.DATABASE_URL,
  SHADOW_DATABASE_URL: "",
  FUTURE_BUDS_DB_TEST_TARGET: "mariadb",
};
const argumentsForCommand = command === "test"
  ? ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.db.config.mjs"]
  : ["node_modules/prisma/build/index.js", "migrate", command];
console.log("Local MariaDB target verified: future_buds_dev");
const result = spawnSync(process.execPath, argumentsForCommand, {
  env: environment,
  stdio: "inherit",
});
process.exit(result.status ?? 1);
