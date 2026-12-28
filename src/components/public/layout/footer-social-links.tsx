"use client";
import {usePathname} from "next/navigation";
import {SocialLinks,type ContactLinks} from "./social-links";
import {path,type Locale} from "@/lib/public/model";

export function FooterSocialLinks(props:{locale:Locale;contact:ContactLinks|null;socials:{platform:string;url:string}[];whatsapp:string|null}){
  const pathname=usePathname().replace(/\/$/,"");
  if(pathname===path(props.locale)||pathname===path(props.locale,"contact"))return null;
  return <SocialLinks {...props}/>;
}
