import {randomBytes, randomUUID, createHash} from "node:crypto";
import {afterAll,beforeAll,describe,expect,it,vi} from "vitest";
import sharp from "sharp";
import {hashPassword} from "better-auth/crypto";
import {getDatabase} from "@/server/database/client";
import {getDatabaseConfiguration} from "@/server/database/config";
import {adminAuthPost} from "@/server/auth/http";
import {loginBucketKey} from "@/server/auth/rate-limit";
import {handleMediaCollection,handleMediaItem,handlePublicMedia} from "@/server/media/http";
import {listPublicTeachers} from "@/server/content/public";

const config = getDatabaseConfiguration();
if (process.env.FUTURE_BUDS_DB_TEST_TARGET !== "mariadb" || config.host !== "127.0.0.1" ||
  config.port !== 3307 || config.database !== "future_buds_dev" || config.user !== "future_buds_app" || config.ssl)
  throw new Error("Refusing non-local media tests");
const db = getDatabase();
const origin = "https://academy.example";
const actor = randomUUID(), email = actor + "@example.invalid", password = randomBytes(24).toString("hex");
const secret = randomBytes(32).toString("hex");
let cookie = "", actorCreated = false, teacherId = "", mediaId = "", key = "";
function action(body: unknown, from = origin) {
  return handleMediaItem(new Request(origin + "/api/admin/media/" + mediaId, {method:"POST",
    headers:{origin:from,cookie,"content-type":"application/json"},body:JSON.stringify(body)}), mediaId);
}
const publicGet = () => handlePublicMedia(new Request(origin + "/api/media/" + key), key);
beforeAll(async () => {
  vi.stubEnv("APP_BASE_URL",origin);
  vi.stubEnv("BETTER_AUTH_SECRET",randomBytes(32).toString("hex"));
  vi.stubEnv("AUTH_RATE_LIMIT_SECRET",secret);
  await db.user.create({data:{id:actor,email,name:"Synthetic media admin",isActive:true,
    accounts:{create:{id:randomUUID(),providerId:"credential",accountId:actor,password:await hashPassword(password)}}}});
  actorCreated = true;
  const login = await adminAuthPost(new Request(origin + "/api/auth/sign-in/email",{method:"POST",
    headers:{origin,"content-type":"application/json"},body:JSON.stringify({email,password})}));
  expect(login.status).toBe(200);
  cookie = login.headers.getSetCookie().map(v=>v.split(";")[0]).join("; ");
  const teacher = await db.teacher.create({data:{status:"DRAFT",translations:{create:[
    {locale:"ar",name:"مدرس اختبار " + actor},{locale:"en",name:"Synthetic teacher " + actor},
  ]}}});
  teacherId = teacher.id;
});
afterAll(async () => {
  try {
    if (teacherId) await db.teacher.deleteMany({where:{id:teacherId}});
    if (mediaId) {
      await db.mediaStorageState.updateMany({where:{id:1,logoId:mediaId},data:{logoId:null}});
      await db.media.deleteMany({where:{id:mediaId}});
    }
    await db.auditEvent.deleteMany({where:{actorId:actor}});
    if(actorCreated) await db.user.delete({where:{id:actor}});
    await db.rateLimitBucket.deleteMany({where:{scope:"LOGIN",keyHash:loginBucketKey(secret)}});
  } finally {await db.$disconnect();vi.unstubAllEnvs();}
});
describe("durable media against local MariaDB", () => {
  it("authenticates and stores optimized binary atomically; draft has no public access", async () => {
    const input = await sharp({create:{width:128,height:64,channels:4,background:"#12345680"}}).png().toBuffer();
    const upload = await handleMediaCollection(new Request(origin + "/api/admin/media",{
      method:"POST",headers:{origin,cookie,"content-type":"image/png","x-media-approved":"true"},
      body:new Uint8Array(input),
    }));
    expect(upload.status).toBe(201);
    const result = await upload.json();
    mediaId = result.item.id; key = result.item.storageKey;
    const row = await db.mediaPayload.findUniqueOrThrow({where:{mediaId}});
    expect(row.sha256).toBe(createHash("sha256").update(row.data).digest("hex"));
    expect((await sharp(row.data).metadata()).format).toBe("webp");
    expect((await publicGet()).status).toBe(404);
    expect((await handleMediaItem(new Request(origin),mediaId)).status).toBe(401);
    const preview = await handleMediaItem(new Request(origin,{headers:{cookie}}),mediaId);
    expect(preview.status).toBe(200);
    expect(createHash("sha256").update(Buffer.from(await preview.arrayBuffer())).digest("hex")).toBe(row.sha256);
    expect((await action({action:"attach",target:"teacher",targetId:teacherId})).status).toBe(400);
  });
  it("publishes only after attachment, respects archival and survives database reconnect",async () => {
    expect((await action({action:"alt",altAr:"اختبار",altEn:"Test image"})).status).toBe(200);
    expect((await action({action:"attach",target:"teacher",targetId:teacherId},"https://evil.example")).status).toBe(403);
    expect((await action({action:"attach",target:"teacher",targetId:teacherId})).status).toBe(200);
    expect((await publicGet()).status).toBe(404);
    await db.teacher.update({where:{id:teacherId},data:{status:"PUBLISHED"}});
    expect((await publicGet()).status).toBe(200);
    const old = createHash("sha256").update(Buffer.from(await (await publicGet()).arrayBuffer())).digest("hex");
    await db.$disconnect();
    await db.$connect();
    const again = await publicGet();
    expect(again.status).toBe(200);
    expect(createHash("sha256").update(Buffer.from(await again.arrayBuffer())).digest("hex")).toBe(old);
    const teachers = await listPublicTeachers("en",{page:1,limit:20,q:actor});
    expect(teachers.items[0]?.image).toMatchObject({url:"/api/media/" + key, alt:"Test image"});
    await db.teacher.update({where:{id:teacherId},data:{status:"ARCHIVED"}});
    expect((await publicGet()).status).toBe(404);
  });
  it("protects referenced images, detaches and deletes payload with audit",async () => {
    expect((await action({action:"delete",confirmed:true})).status).toBe(409);
    expect((await action({action:"detach",target:"teacher",targetId:teacherId})).status).toBe(200);
    // If a real local logo already exists, never overwrite it in a fixture.
    const state = await db.mediaStorageState.findUniqueOrThrow({where:{id:1}});
    if (!state.logoId) {
      expect((await action({action:"attach",target:"logo"})).status).toBe(200);
      expect((await publicGet()).status).toBe(200);
      expect((await action({action:"delete",confirmed:true})).status).toBe(409);
      expect((await action({action:"detach",target:"logo"})).status).toBe(200);
    }
    expect((await action({action:"delete",confirmed:false})).status).toBe(400);
    expect((await action({action:"delete",confirmed:true})).status).toBe(200);
    expect(await db.mediaPayload.count({where:{mediaId}})).toBe(0);
    expect(await db.auditEvent.count({where:{actorId:actor,entityId:mediaId,action:"MEDIA_DELETE"}})).toBe(1);
  });
});
