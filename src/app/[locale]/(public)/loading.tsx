import {getLocale} from "next-intl/server";
export default async function Loading(){const ar=await getLocale()==="ar";return <div className="page-shell" role="status" aria-live="polite"><p>{ar?"جارٍ التحميل…":"Loading…"}</p></div>;}
