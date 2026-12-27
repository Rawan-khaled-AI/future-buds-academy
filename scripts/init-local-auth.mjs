import { appendFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";

try {
  const path = ".env";
  const text = readFileSync(path, "utf8");
  const values = parse(text);
  const db = new URL(values.DATABASE_URL);
  if (db.protocol !== "mysql:" || db.hostname !== "127.0.0.1" ||
    db.port !== "3307" || db.pathname !== "/future_buds_dev" ||
    decodeURIComponent(db.username) !== "future_buds_app" ||
    !db.password || db.search || db.hash ||
    values.APP_BASE_URL !== "http://localhost:3000") {
    throw new Error("Not the expected local environment");
  }

  const keys = ["BETTER_AUTH_SECRET", "AUTH_RATE_LIMIT_SECRET"];
  for (const key of keys) {
    if (Object.hasOwn(values, key) && !/^[a-f0-9]{64}$/i.test(values[key])) {
      throw new Error("Existing invalid auth secret");
    }
  }
  if (values.BETTER_AUTH_SECRET && values.AUTH_RATE_LIMIT_SECRET &&
    values.BETTER_AUTH_SECRET.toLowerCase() === values.AUTH_RATE_LIMIT_SECRET.toLowerCase()) {
    throw new Error("Existing matching secrets");
  }
  const additions = keys.filter((key) => !Object.hasOwn(values, key))
    .map((key) => key + "=" + randomBytes(32).toString("hex"));
  if (additions.length) appendFileSync(path, "\n" + additions.join("\n") + "\n", "utf8");
  console.log("Local authentication configuration ready. No secrets printed or overwritten.");
} catch {
  console.error("Local authentication setup refused. Check the existing .env privately; nothing sensitive was printed.");
  process.exitCode = 1;
}
