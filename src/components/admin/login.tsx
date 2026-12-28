"use client";
import {useState,type FormEvent} from "react";
import {OfficialLogo} from "@/components/public/layout/official-logo";
import {ThemeSwitcher} from "@/components/shared/theme-switcher";
import {sendJson,errorMessage} from "@/lib/admin/api";
import {t,type Locale} from "@/lib/admin/sections";
export function Login({locale}: {locale:Locale}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  async function login(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(busy)return; setBusy(true);setError("");
    const form=e.currentTarget;
    const data=new FormData(form);
    try {
      await sendJson("/api/auth/sign-in/email",{email:String(data.get("email")),password:String(data.get("password"))});
      form.reset(); window.location.replace("/"+locale+"/admin/overview");
    } catch(err){setError(errorMessage(err,locale));setBusy(false);}
  }
  return <div className="ad-admin ad-login">
    <div className="ad-login-top"><a href={"/"+(locale==="ar"?"en":"ar")+"/admin/login"}>{locale==="ar"?"English":"العربية"}</a><ThemeSwitcher/></div>
    <main className="ad-login-card ad-panel">
      <div className="ad-mark" aria-hidden="true"><OfficialLogo label=""/></div>
      <p className="ad-muted">{t(locale,"أكاديمية براعم المستقبل","Future Buds Academy")}</p>
      <h1>{t(locale,"تسجيل دخول الإدارة","Administrator sign in")}</h1>
      <form method="post" className="ad-stack" onSubmit={login}>
        <label>{t(locale,"البريد الإلكتروني","Email")}<input name="email" type="email" autoComplete="username" required maxLength={254} dir="ltr"/></label>
        <label>{t(locale,"كلمة المرور","Password")}<input name="password" type="password" autoComplete="current-password" required maxLength={128} dir="ltr"/></label>
        {error&&<p role="alert" className="ad-alert">{error}</p>}
        <button className="ad-primary" disabled={busy}>{busy?t(locale,"جارٍ الدخول…","Signing in…"):t(locale,"تسجيل الدخول","Sign in")}</button>
      </form>
      <a className="ad-muted" href={"/"+locale}>{t(locale,"العودة للموقع","Back to website")}</a>
    </main>
  </div>;
}
