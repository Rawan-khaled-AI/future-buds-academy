// Explicit offline maintenance only. Never invoked by the build, startup or public HTTP API.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { readAdminCredentials, syncAdminCredentials } from "./admin-credentials.ts";

let db;
try {
  const [mode, flag, extra] = process.argv.slice(2);
  if (!["local", "production"].includes(mode) || !["--preview", "--apply"].includes(flag) || extra !== undefined)
    throw new Error("Usage: node scripts/sync-admin-credentials.mjs local|production --preview|--apply");

  // Local reads the ignored .env; production reads explicitly injected server environment only.
  const env = mode === "local" ? parse(readFileSync(".env")) : { ...process.env };
  const credentials = readAdminCredentials(env);
  const preflight = spawnSync(process.execPath, ["scripts/check-release-config.mjs", mode], {
    // No credential values passed to a child process.
    env: Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      !["FUTURE_BUDS_ADMIN_EMAIL", "FUTURE_BUDS_ADMIN_PASSWORD"].includes(key))),
    stdio: "inherit",
  });
  if (preflight.status !== 0) throw new Error("Configuration preflight failed");

  const url = new URL(env.DATABASE_URL);
  const host = url.hostname.toLowerCase(), port = url.port ? Number(url.port) : 3306;
  const user = decodeURIComponent(url.username), password = decodeURIComponent(url.password);
  const database = decodeURIComponent(url.pathname.slice(1));
  const ssl = env.DATABASE_TLS === "required";
  if (url.protocol !== "mysql:" || url.search || url.hash || !user || !password ||
      !/^[a-z0-9][a-z0-9.-]*$/.test(host) || !/^[A-Za-z0-9_-]{1,64}$/.test(database) ||
      !Number.isInteger(port) || port < 1 || port > 65535 ||
      (host !== "localhost" && host !== "127.0.0.1" && !ssl))
    throw new Error("Invalid database target");
  if (mode === "local" && (host !== "127.0.0.1" || port !== 3307 || database !== "future_buds_dev" || user !== "future_buds_app" || ssl))
    throw new Error("Invalid local target");
  if (mode === "production" && ["future_buds_dev", "future_buds_shadow"].includes(database))
    throw new Error("Invalid production target");

  const { PrismaClient } = await import("../src/generated/prisma/client.ts");
  db = new PrismaClient({ adapter: new PrismaMariaDb({
    host, port, user, password, database, ssl, connectionLimit: 1, connectTimeout: 5000, timezone: "Z",
  }), log: [] });
  const version = await db.$queryRaw`SELECT VERSION() AS version, DATABASE() AS dbName`;
  if (!String(version[0]?.version).toLowerCase().includes("mariadb") || version[0]?.dbName !== database)
    throw new Error("Database target verification failed");

  const outcome = await syncAdminCredentials(db, credentials, flag === "--apply");
  if (outcome === "unchanged") console.log("Admin credentials already match. No changes or session revocation.");
  else if (flag === "--preview") console.log("Preview only: " + outcome + " administrator credentials. No writes.");
  else console.log(outcome === "create" ? "Owner account created." : "Owner credentials updated. Existing sessions revoked.");
  console.log("No email, password or token printed.");
} catch {
  console.error("Admin credential synchronization refused or failed. Check the target, .env values, migration status and single active owner. No secret printed.");
  process.exitCode = 1;
} finally {
  delete process.env.FUTURE_BUDS_ADMIN_EMAIL;
  delete process.env.FUTURE_BUDS_ADMIN_PASSWORD;
  if (db) await db.$disconnect();
}
