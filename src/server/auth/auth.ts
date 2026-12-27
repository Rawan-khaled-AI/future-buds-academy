import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getDatabase } from "@/server/database/client";
import { getAuthConfiguration } from "./config";

function createAdminAuth() {
  const config = getAuthConfiguration();
  const db = getDatabase();

  return betterAuth({
    appName: "Future Buds Academy",
    baseURL: config.origin,
    basePath: "/api/auth",
    secret: config.secret,
    database: prismaAdapter(db, { provider: "mysql" }),
    trustedOrigins: [config.origin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: false, // Only a privately provisioned admin can log in.
      minPasswordLength: 14,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        isActive: { type: "boolean", required: false, defaultValue: false, input: false },
      },
    },
    session: {
      expiresIn: 8 * 60 * 60,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    advanced: {
      cookiePrefix: "future-buds",
      useSecureCookies: config.secure,
      disableCSRFCheck: false,
      disableOriginCheck: false,
      trustedProxyHeaders: false,
      ipAddress: { disableIpTracking: true },
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
    },
    // The only public sign-in boundary has its own atomic, database-backed limit.
    rateLimit: { enabled: false },
    logger: { disabled: true },
    telemetry: { enabled: false },
    databaseHooks: {
      user: { create: { before: async () => false } },
      session: {
        create: {
          before: async (session) => {
            const user = await db.user.findUnique({
              where: { id: session.userId }, select: { isActive: true },
            });
            if (!user?.isActive) return false;
            return { data: { ipAddress: null, userAgent: null } };
          },
        },
      },
    },
  });
}

const cache = globalThis as typeof globalThis & {
  futureBudsAuth?: ReturnType<typeof createAdminAuth>;
};

// No secret, client creation or database query at module import/build time.
export function getAuth() {
  return cache.futureBudsAuth ??= createAdminAuth();
}
