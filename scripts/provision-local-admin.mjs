import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parse } from "dotenv";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

let db;
try {
  const configuration = parse(readFileSync(".env"));
  const url = new URL(configuration.DATABASE_URL);
  if (url.protocol !== "mysql:" || url.hostname !== "127.0.0.1" ||
      url.port !== "3307" || url.pathname !== "/future_buds_dev" ||
      decodeURIComponent(url.username) !== "future_buds_app" || url.search || url.hash ||
      !url.password) throw new Error("Invalid local database");

  const email = z.email().max(254).parse(process.env.FUTURE_BUDS_ADMIN_EMAIL?.trim().toLowerCase());
  const password = z.string().min(14).max(128).parse(process.env.FUTURE_BUDS_ADMIN_PASSWORD);
  // Discard these process environment entries before subsequent operations.
  delete process.env.FUTURE_BUDS_ADMIN_EMAIL;
  delete process.env.FUTURE_BUDS_ADMIN_PASSWORD;

  const { PrismaClient } = await import("../src/generated/prisma/client.ts");
  db = new PrismaClient({ adapter: new PrismaMariaDb({
    host: url.hostname, port: Number(url.port), user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password), database: "future_buds_dev",
    connectionLimit: 1, connectTimeout: 5000, timezone: "Z",
  }) });

  const version = await db.$queryRaw`SELECT VERSION() AS version`;
  if (!String(version[0]?.version).toLowerCase().includes("mariadb")) {
    throw new Error("Incorrect engine");
  }

  if (await db.user.count() !== 0) {
    console.error("An admin record already exists. No changes were made.");
    process.exitCode = 1;
  } else {
    const passwordHash = await hashPassword(password);
    // Fixed ID makes concurrent attempts fail atomically on a unique key.
    const id = "future-buds-owner";
    await db.$transaction(async (tx) => {
      if (await tx.user.count() !== 0) throw new Error("Admin exists");
      await tx.user.create({ data: {
        id, name: "Academy administrator", email, isActive: true, emailVerified: false,
        accounts: { create: {
          id: randomUUID(), providerId: "credential", accountId: id, password: passwordHash,
        } },
      } });
    });
    console.log("Local administrator provisioned. No password was printed.");
  }
} catch {
  console.error("Admin provisioning failed. Check local configuration, password length and migration status. No secret is displayed.");
  process.exitCode = 1;
} finally {
  delete process.env.FUTURE_BUDS_ADMIN_EMAIL;
  delete process.env.FUTURE_BUDS_ADMIN_PASSWORD;
  if (db) await db.$disconnect();
}
