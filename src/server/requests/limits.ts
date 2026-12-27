import "server-only";
import { createHmac } from "node:crypto";
import { getDatabase } from "@/server/database/client";
import { getAuthConfiguration } from "@/server/auth/config";
import { AppError } from "@/lib/app-error";

type Scope = "REGISTRATION" | "INQUIRY";
export function requestBucketKey(secret: string, scope: Scope, subject: string) {
  return createHmac("sha256", secret).update("future-buds:requests:v1:" + scope + ":" + subject).digest("hex");
}
export async function consumeRequestAttempt(scope: Scope, contact?: string, now = new Date()) {
  const db = getDatabase();
  const secret = getAuthConfiguration().rateSecret;
  const globalKey = requestBucketKey(secret, scope, "global");
  const consume = async (key: string, max: number, ms: number) => {
    const start = new Date(Math.floor(now.getTime() / ms) * ms);
    const expires = new Date(start.getTime() + ms);
    const count = await db.$transaction(async tx => {
      await tx.$executeRaw`
        INSERT INTO \`RateLimitBucket\` (\`scope\`, \`keyHash\`, \`windowStart\`, \`count\`, \`expiresAt\`)
        VALUES (${scope}, ${key}, ${start}, 1, ${expires})
        ON DUPLICATE KEY UPDATE \`count\` = LEAST(\`count\` + 1, ${max + 1})
      `;
      const rows = await tx.$queryRaw<Array<{count: number | bigint}>>`
        SELECT \`count\` FROM \`RateLimitBucket\` WHERE \`scope\` = ${scope}
          AND \`keyHash\` = ${key} AND \`windowStart\` = ${start} FOR UPDATE
      `;
      if (rows.length !== 1) throw new AppError("SERVICE_UNAVAILABLE");
      return Number(rows[0].count);
    });
    if (key === globalKey && count === 1) {
      // Bounded cleanup; never removes live counters or login counters.
      await db.$executeRaw`DELETE FROM \`RateLimitBucket\` WHERE \`scope\` = ${scope} AND \`expiresAt\` <= ${now} LIMIT 500`;
    }
    if (count > max) throw new AppError("RATE_LIMITED");
  };
  // No trust in forwarded headers. Global limit also covers contact-free inquiries.
  await consume(globalKey, 60, 60_000);
  if (contact) await consume(requestBucketKey(secret, scope, "phone:" + contact), 5, 600_000);
}
