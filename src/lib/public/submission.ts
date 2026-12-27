export type SubmissionResource="registrations"|"inquiries";
export type Payload=Record<string,string|number|boolean|null>;
export function resultKind(status:number,ack:unknown) {
  if(status>=200&&status<300&&ack&&typeof ack==="object"&&"ok" in ack&&ack.ok===true)return "saved";
  if([400,403,404,409,422,429].includes(status))return "rejected";
  return "uncertain";
}
// An ambiguous failure retains the exact payload and UUID (no duplicate logical request).
export async function submit(resource:SubmissionResource,payload:Payload) {
  try {
    const res=await fetch("/api/public/requests/"+resource,{method:"POST",credentials:"same-origin",cache:"no-store",redirect:"error",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
    const ack:unknown=await res.json().catch(()=>null);
    return {kind:resultKind(res.status,ack),status:res.status};
  } catch {return {kind:"uncertain",status:0} as const;}
}
