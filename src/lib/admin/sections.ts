export type Locale = "ar" | "en";
export const t = (locale: Locale, ar: string, en: string) => locale === "ar" ? ar : en;
export const groups = [
  {label:["المتابعة","Workspace"], items:[["overview","نظرة عامة","Overview"],["registrations","طلبات التسجيل","Registrations"],["inquiries","الاستفسارات","Inquiries"]]},
  {label:["التعليم","Education"], items:[["courses","الكورسات","Courses"],["teachers","المدرسون","Teachers"],["stages","المراحل","Stages"],["grades","الصفوف","Grades"],["subjects","المواد","Subjects"]]},
  {label:["الموقع","Website"], items:[["pages","محتوى الصفحات","Pages"],["reviews","التقييمات","Reviews"],["media","الصور واللوجو","Media"]]},
  {label:["الإعدادات","Settings"], items:[["settings","بيانات الأكاديمية","Academy details"],["socials","السوشيال ميديا","Social links"],["templates","رسائل واتساب","WhatsApp templates"],["privacy","الخصوصية","Privacy policy"]]},
] as const;
export type Section = typeof groups[number]["items"][number][0];
export function isSection(value: string): value is Section {
  return groups.some(group => group.items.some(item => item[0] === value));
}
export function sectionTitle(locale: Locale, section: Section) {
  for (const group of groups) for (const item of group.items) if (item[0] === section) return t(locale,item[1],item[2]);
  return section;
}
