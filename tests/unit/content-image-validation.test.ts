import {describe,it,expect,vi,beforeEach} from "vitest";
const mocks=vi.hoisted(()=>({
  find:vi.fn(),create:vi.fn(),update:vi.fn(),translation:vi.fn(),audit:vi.fn(),
}));
vi.mock("@/server/database/client",()=>({getDatabase:()=>({
  $transaction:async(task:(tx:unknown)=>Promise<unknown>)=>task({
    media:{findFirst:mocks.find},teacher:{create:mocks.create,update:mocks.update},
    teacherTranslation:{upsert:mocks.translation},auditEvent:{create:mocks.audit},
  }),
})}));
import {saveAdminContent} from "@/server/content/admin";
const teacher={translations:{ar:{name:"مدرس اختبار"},en:{name:"Synthetic teacher"}}};
beforeEach(()=>{
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({id:"teacher"});
  mocks.update.mockResolvedValue({id:"teacher"});
  mocks.find.mockResolvedValue({altAr:"وصف",altEn:"Description"});
});
describe("direct content image assignment",()=>{
  it("validates the managed image and writes its ID in the same content save",async()=>{
    await saveAdminContent("admin","teachers",undefined,{...teacher,imageId:"media-1"});
    expect(mocks.find).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({
      id:"media-1",driver:"database-v1",mimeType:"image/webp",payload:{isNot:null},
    })}));
    expect(mocks.create).toHaveBeenCalledWith({data:expect.objectContaining({imageId:"media-1"})});
  });
  it.each([null,{altAr:"",altEn:"Description"}])("rejects missing or undescribed media",async(media)=>{
    mocks.find.mockResolvedValue(media);
    await expect(saveAdminContent("admin","teachers",undefined,{...teacher,imageId:"invalid"})).rejects.toThrow("VALIDATION_ERROR");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("preserves old references when omitted; detaches only on explicit null",async()=>{
    await saveAdminContent("admin","teachers","teacher",teacher);
    expect(mocks.update.mock.calls[0][0].data).not.toHaveProperty("imageId");
    await saveAdminContent("admin","teachers","teacher",{...teacher,imageId:null});
    expect(mocks.update.mock.calls[1][0].data.imageId).toBeNull();
    expect(mocks.find).not.toHaveBeenCalled();
  });
});
