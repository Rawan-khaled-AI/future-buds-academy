import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { getDatabaseConfiguration } from "./config";

const runtimeCache = globalThis as typeof globalThis & {
  futureBudsDatabaseClient?: PrismaClient;
};

/** One lazy client/pool per Node runtime, including development hot reload. */
export function getDatabase(): PrismaClient {
  if (runtimeCache.futureBudsDatabaseClient) return runtimeCache.futureBudsDatabaseClient;

  const configuration = getDatabaseConfiguration();
  const adapter = new PrismaMariaDb({
    ...configuration,
    connectionLimit: 5,
    minimumIdle: 0,
    connectTimeout: 5_000,
    acquireTimeout: 8_000,
    idleTimeout: 60,
    queryTimeout: 5_000,
    socketTimeout: 10_000,
    timezone: "Z",
  });

  const client = new PrismaClient({ adapter, log: [] });
  runtimeCache.futureBudsDatabaseClient = client;
  return client;
}
