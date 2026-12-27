import "server-only";

import { getDatabase } from "./client";

type Probe = () => Promise<boolean>;

/** Single-flight plus a short cache: repeated public probes cannot open new pools. */
export function createReadinessCheck(
  probe: Probe,
  now: () => number = Date.now,
): () => Promise<boolean> {
  let cached: { ok: boolean; expiresAt: number } | undefined;
  let pending: Promise<boolean> | undefined;

  return function check(): Promise<boolean> {
    if (pending) return pending;
    if (cached && now() < cached.expiresAt) return Promise.resolve(cached.ok);

    pending = Promise.resolve()
      .then(probe)
      .catch(() => false)
      .then((ok) => {
        cached = { ok, expiresAt: now() + 10_000 };
        return ok;
      })
      .finally(() => { pending = undefined; });

    return pending;
  };
}

export const checkDatabaseReadiness = createReadinessCheck(async () => {
  const rows = await getDatabase().$queryRaw<Array<{ ready: number | bigint }>>`SELECT 1 AS ready`;
  return rows.length === 1 && (rows[0].ready === 1 || rows[0].ready === BigInt(1));
});
