import "server-only";
export function parseOrigin(value:string|undefined) {
  try {
    const u=new URL(value??"");
    const local=u.hostname==="localhost"||u.hostname==="127.0.0.1";
    if(u.username||u.password||u.pathname!=="/"||u.search||u.hash||(u.protocol!=="https:"&&!(local&&u.protocol==="http:")))return null;
    return u.origin;
  } catch {return null;}
}
export function isIndexingEnabled(values:{APP_BASE_URL?:string;SITE_INDEXING_ENABLED?:string}) {
  const origin=parseOrigin(values.APP_BASE_URL);
  if(!origin||values.SITE_INDEXING_ENABLED!=="true")return false;
  const u=new URL(origin);
  return u.protocol==="https:"&&u.hostname!=="localhost"&&u.hostname!=="127.0.0.1"&&!u.hostname.endsWith(".localhost");
}
// Explicit, temporary audit mode for a loopback-only production build.
export function isLocalSeoAuditEnabled(values:{APP_BASE_URL?:string;SITE_LOCAL_SEO_AUDIT?:string}) {
  return values.SITE_LOCAL_SEO_AUDIT==="true"&&parseOrigin(values.APP_BASE_URL)==="http://localhost:3000";
}
export function publicRelease(){
  const values={APP_BASE_URL:process.env.APP_BASE_URL,SITE_INDEXING_ENABLED:process.env.SITE_INDEXING_ENABLED,SITE_LOCAL_SEO_AUDIT:process.env.SITE_LOCAL_SEO_AUDIT};
  return {origin:parseOrigin(values.APP_BASE_URL),indexing:isIndexingEnabled(values)||isLocalSeoAuditEnabled(values)};
}
