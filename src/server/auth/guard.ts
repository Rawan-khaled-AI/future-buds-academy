import "server-only";

import { AppError } from "@/lib/app-error";
import { getDatabase } from "@/server/database/client";
import { getAuth } from "./auth";

/** Every protected loader, route and mutation must call this server-side. */
export async function requireAdmin(headers: Headers) {
  const session = await getAuth().api.getSession({
    headers,
    query: { disableCookieCache: true },
  });
  if (!session?.user?.id) throw new AppError("UNAUTHENTICATED");

  // Check current account state in the database, not a browser claim.
  const admin = await getDatabase().user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, isActive: true },
  });
  if (!admin?.isActive) throw new AppError("UNAUTHENTICATED");
  return { id: admin.id, name: admin.name };
}
