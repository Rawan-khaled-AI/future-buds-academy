import "server-only";

import { parseServerEnvironment } from "@/config/env-schema";

/**
 * Read runtime configuration explicitly. No database or authentication secret
 * is required until the corresponding integration is implemented.
 */
export function getServerEnvironment() {
  return parseServerEnvironment({
    NODE_ENV: process.env.NODE_ENV,
    APP_BASE_URL: process.env.APP_BASE_URL,
  });
}
