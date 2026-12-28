import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

const ownerId = "future-buds-owner";

export function readAdminCredentials(values: Record<string, string | undefined>) {
  return {
    email: z.email().max(254).parse(values.FUTURE_BUDS_ADMIN_EMAIL?.trim().toLowerCase()),
    password: z.string().min(14).max(128).parse(values.FUTURE_BUDS_ADMIN_PASSWORD),
  };
}

/** Offline owner-only maintenance. Call while the application is stopped. */
export async function syncAdminCredentials(db: PrismaClient, input: ReturnType<typeof readAdminCredentials>, apply: boolean) {
  const { email, password } = readAdminCredentials({
    FUTURE_BUDS_ADMIN_EMAIL: input.email, FUTURE_BUDS_ADMIN_PASSWORD: input.password,
  });
  return db.$transaction(async tx => {
    const count = await tx.user.count();
    const owner = await tx.user.findUnique({ where: { id: ownerId }, include: { accounts: true } });
    if (!owner && count === 0) {
      if (apply) {
        await tx.user.create({ data: {
          id: ownerId, name: "Academy administrator", email, isActive: true, emailVerified: false,
          accounts: { create: { id: randomUUID(), providerId: "credential", accountId: ownerId, password: await hashPassword(password) } },
        } });
        await tx.auditEvent.create({ data: { actorId: ownerId, action: "ADMIN_PROVISION", entityType: "admin", entityId: ownerId } });
      }
      return "create";
    }
    if (!owner || count !== 1 || !owner.isActive || owner.accounts.length !== 1)
      throw new Error("Unexpected administrator configuration");
    const account = owner.accounts[0];
    if (account.providerId !== "credential" || account.accountId !== ownerId || !account.password)
      throw new Error("Unexpected credential configuration");

    const emailChanged = owner.email !== email;
    const passwordChanged = !(await verifyPassword({ hash: account.password, password }));
    if (!emailChanged && !passwordChanged) return "unchanged";
    if (apply) {
      if (emailChanged) await tx.user.update({ where: { id: ownerId }, data: { email, emailVerified: false } });
      if (passwordChanged) await tx.account.update({ where: { id: account.id }, data: { password: await hashPassword(password) } });
      await tx.session.deleteMany({ where: { userId: ownerId } });
      await tx.auditEvent.create({ data: { actorId: ownerId, action: "ADMIN_CREDENTIAL_ROTATION", entityType: "admin", entityId: ownerId } });
    }
    return "update";
  }, { isolationLevel: "Serializable", timeout: 15_000, maxWait: 5_000 });
}
