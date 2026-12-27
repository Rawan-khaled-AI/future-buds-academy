import "server-only";

import { createHmac } from "node:crypto";
import { getDatabase } from "@/server/database/client";
import { getAuthConfiguration } from "./config";

const LIMIT = 10;
const WINDOW_MS = 60_000;

export function loginBucketKey(secret: string) {
  // One administrator; bounded global bucket, no untrusted IP or email storage.
  return createHmac("sha256", secret).update("future-buds:login:global:v1").digest("hex");
}

export async function consumeLoginAttempt(now = new Date()): Promise<boolean> {
  const key = loginBucketKey(getAuthConfiguration().rateSecret);
  const windowStart = new Date(Math.floor(now.getTime() / WINDOW_MS) * WINDOW_MS);
  const expiresAt = new Date(windowStart.getTime() + WINDOW_MS);
  const db = getDatabase();

  const count = await db.$transaction(async (tx) => {
    await tx.$executeRaw`
      INSERT INTO \`RateLimitBucket\` (\`scope\`, \`keyHash\`, \`windowStart\`, \`count\`, \`expiresAt\`)
      VALUES ('LOGIN', ${key}, ${windowStart}, 1, ${expiresAt})
      ON DUPLICATE KEY UPDATE \`count\` = LEAST(\`count\` + 1, ${LIMIT + 1})
    `;
    const rows = await tx.$queryRaw<Array<{ count: number | bigint }>>`
      SELECT \`count\` FROM \`RateLimitBucket\`
      WHERE \`scope\` = 'LOGIN' AND \`keyHash\` = ${key} AND \`windowStart\` = ${windowStart}
      FOR UPDATE
    `;
    if (rows.length !== 1) throw new Error("Login limiter unavailable");
    return Number(rows[0].count);
  });

  // Only one request in a new window cleans expired rows. Failed cleanup
  // must not bypass the already committed limiter decision.
  if (count === 1) {
    await db.$executeRaw`
      DELETE FROM \`RateLimitBucket\`
      WHERE \`scope\` = 'LOGIN' AND \`keyHash\` = ${key} AND \`expiresAt\` <= ${now}
      LIMIT 200
    `;
  }
  return count <= LIMIT;
}
