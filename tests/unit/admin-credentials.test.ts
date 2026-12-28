import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { readAdminCredentials, syncAdminCredentials } from "../../scripts/admin-credentials";

const id = "future-buds-owner";
const previous = {email:"old@example.invalid",password:"synthetic-old-password"};
const next = {email:"new@example.invalid",password:"synthetic-new-password"};
const tx = {
  user:{count:vi.fn(),findUnique:vi.fn(),create:vi.fn(),update:vi.fn()},
  account:{update:vi.fn()}, session:{deleteMany:vi.fn()}, auditEvent:{create:vi.fn()},
};
const db = {$transaction: async (task:(v:typeof tx)=>Promise<unknown>) => task(tx)} as unknown as PrismaClient;
let owner: {email:string;isActive:boolean;accounts:{id:string;providerId:string;accountId:string;password:string}[]};
beforeEach(async()=>{
  vi.resetAllMocks();
  owner={email:previous.email,isActive:true,accounts:[{id:"credential",providerId:"credential",accountId:id,password:await hashPassword(previous.password)}]};
  tx.user.count.mockResolvedValue(1);
  tx.user.findUnique.mockResolvedValue(owner);
});
describe("offline admin credential synchronization",()=>{
  it("normalizes the email and rejects missing or short credentials",()=>{
    expect(readAdminCredentials({FUTURE_BUDS_ADMIN_EMAIL:" NEW@example.invalid ",FUTURE_BUDS_ADMIN_PASSWORD:next.password})).toEqual(next);
    expect(()=>readAdminCredentials({FUTURE_BUDS_ADMIN_EMAIL:next.email,FUTURE_BUDS_ADMIN_PASSWORD:"short"})).toThrow();
    expect(()=>readAdminCredentials({})).toThrow();
  });
  it("previews a rotation without any writes",async()=>{
    expect(await syncAdminCredentials(db,next,false)).toBe("update");
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.account.update).not.toHaveBeenCalled();
    expect(tx.session.deleteMany).not.toHaveBeenCalled();
    expect(tx.auditEvent.create).not.toHaveBeenCalled();
  });
  it("updates the fixed owner and hash and invalidates sessions",async()=>{
    expect(await syncAdminCredentials(db,next,true)).toBe("update");
    expect(tx.user.update).toHaveBeenCalledWith({where:{id},data:{email:next.email,emailVerified:false}});
    const hash=tx.account.update.mock.calls[0][0].data.password;
    expect(hash).not.toBe(next.password);
    expect(await verifyPassword({hash,password:next.password})).toBe(true);
    expect(await verifyPassword({hash,password:previous.password})).toBe(false);
    expect(tx.session.deleteMany).toHaveBeenCalledWith({where:{userId:id}});
    expect(tx.auditEvent.create).toHaveBeenCalledWith({data:{actorId:id,action:"ADMIN_CREDENTIAL_ROTATION",entityType:"admin",entityId:id}});
  });
  it("does not reset sessions or rewrite an identical password",async()=>{
    expect(await syncAdminCredentials(db,previous,true)).toBe("unchanged");
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.account.update).not.toHaveBeenCalled();
    expect(tx.session.deleteMany).not.toHaveBeenCalled();
  });
  it("creates only an empty database owner, with a hash, after explicit apply",async()=>{
    tx.user.count.mockResolvedValue(0);
    tx.user.findUnique.mockResolvedValue(null);
    expect(await syncAdminCredentials(db,next,false)).toBe("create");
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(await syncAdminCredentials(db,next,true)).toBe("create");
    const data=tx.user.create.mock.calls[0][0].data;
    expect(data.id).toBe(id);
    expect(data.email).toBe(next.email);
    expect(await verifyPassword({hash:data.accounts.create.password,password:next.password})).toBe(true);
  });
  it("refuses an unexpected, multiple or disabled owner",async()=>{
    tx.user.findUnique.mockResolvedValue(null);
    await expect(syncAdminCredentials(db,next,true)).rejects.toThrow();
    tx.user.findUnique.mockResolvedValue(owner);
    tx.user.count.mockResolvedValue(2);
    await expect(syncAdminCredentials(db,next,true)).rejects.toThrow();
    tx.user.count.mockResolvedValue(1);
    tx.user.findUnique.mockResolvedValue({...owner,isActive:false});
    await expect(syncAdminCredentials(db,next,true)).rejects.toThrow();
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.user.update).not.toHaveBeenCalled();
  });
});
