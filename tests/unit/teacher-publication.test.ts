import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({find:vi.fn(), update:vi.fn(), remove:vi.fn(), audit:vi.fn(), media:vi.fn()}));
vi.mock("@/server/database/client", () => ({getDatabase:()=>({
  $transaction:async (task:(tx:unknown)=>Promise<unknown>) => task({
    teacher:{findUnique:m.find,update:m.update,delete:m.remove},
    auditEvent:{create:m.audit},media:{findFirst:m.media},
  }),
})}));
import {changeTeacherPublication} from "@/server/content/admin";
const teacher = {id:"teacher",imageId:"photo",translations:[{locale:"ar",name:"معلمة"},{locale:"en",name:"Teacher"}]};
beforeEach(()=>{
  vi.resetAllMocks();
  m.find.mockResolvedValue(teacher);
  m.media.mockResolvedValue({altAr:"صورة",altEn:"Image"});
});
describe("teacher-only publication lifecycle",()=>{
  it.each([{}, {action:"delete",confirmed:false}, {action:"delete",confirmed:true,actorId:"other"}, {action:"other",confirmed:true}])("rejects invalid or unconfirmed actions",async input=>{
    await expect(changeTeacherPublication("admin","teacher",input)).rejects.toThrow("VALIDATION_ERROR");
    expect(m.find).not.toHaveBeenCalled();
  });
  it("hides without deleting data or changing image and records an audit event",async()=>{
    await changeTeacherPublication("admin","teacher",{action:"hide",confirmed:true});
    expect(m.update).toHaveBeenCalledWith({where:{id:"teacher"},data:{status:"ARCHIVED"}});
    expect(m.remove).not.toHaveBeenCalled();
    expect(m.audit).toHaveBeenCalledWith({data:{actorId:"admin",action:"CONTENT_HIDE",entityType:"teachers",entityId:"teacher"}});
  });
  it("restores only with bilingual names and a valid attached image",async()=>{
    await changeTeacherPublication("admin","teacher",{action:"publish",confirmed:true});
    expect(m.update).toHaveBeenCalledWith({where:{id:"teacher"},data:{status:"PUBLISHED"}});
    m.update.mockClear();
    m.media.mockResolvedValue(null);
    await expect(changeTeacherPublication("admin","teacher",{action:"publish",confirmed:true})).rejects.toThrow("VALIDATION_ERROR");
    expect(m.update).not.toHaveBeenCalled();
    m.find.mockResolvedValue({...teacher,translations:[]});
    await expect(changeTeacherPublication("admin","teacher",{action:"publish",confirmed:true})).rejects.toThrow("VALIDATION_ERROR");
  });
  it("deletes the teacher only; records deletion and leaves the reusable media alone",async()=>{
    await changeTeacherPublication("admin","teacher",{action:"delete",confirmed:true});
    expect(m.remove).toHaveBeenCalledWith({where:{id:"teacher"}});
    expect(m.update).not.toHaveBeenCalled();
    expect(m.media).not.toHaveBeenCalled();
    expect(m.audit).toHaveBeenCalledWith({data:{actorId:"admin",action:"CONTENT_DELETE",entityType:"teachers",entityId:"teacher"}});
  });
  it("returns not found for a missing teacher",async()=>{
    m.find.mockResolvedValue(null);
    await expect(changeTeacherPublication("admin","missing",{action:"delete",confirmed:true})).rejects.toThrow("NOT_FOUND");
    expect(m.audit).not.toHaveBeenCalled();
  });
});
