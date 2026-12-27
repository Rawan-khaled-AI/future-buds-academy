import {headers} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {requireAdmin} from "@/server/auth/guard";
import {AppError} from "@/lib/app-error";
import {isSection} from "@/lib/admin/sections";
import {AdminDashboard} from "@/components/admin/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export default async function AdminSection({params}: {params:Promise<{locale:string;section:string}>}) {
  const {locale,section}=await params;
  if((locale!=="ar"&&locale!=="en")||!isSection(section)) notFound();
  let admin: {id:string;name:string};
  try {admin=await requireAdmin(new Headers(await headers()));}
  catch(error) {
    if(error instanceof AppError && error.code==="UNAUTHENTICATED") redirect("/"+locale+"/admin/login");
    return <main className="ad-admin ad-login"><div className="ad-panel ad-login-card" role="alert"><h1>{locale==="ar"?"الخدمة غير متاحة مؤقتًا":"Administration temporarily unavailable"}</h1><a href={"/"+locale+"/admin/login"}>{locale==="ar"?"العودة لتسجيل الدخول":"Return to sign in"}</a></div></main>;
  }
  return <AdminDashboard locale={locale} section={section} adminName={admin.name}/>;
}
