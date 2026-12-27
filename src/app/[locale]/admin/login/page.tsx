import {headers} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {requireAdmin} from "@/server/auth/guard";
import {Login} from "@/components/admin/login";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export default async function LoginPage({params}: {params:Promise<{locale:string}>}) {
  const {locale}=await params;
  if(locale!=="ar"&&locale!=="en") notFound();
  let signedIn=false;
  try {await requireAdmin(new Headers(await headers()));signedIn=true;} catch { /* API reports safe authentication errors. */ }
  if(signedIn) redirect("/"+locale+"/admin/overview");
  return <Login locale={locale}/>;
}
