import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

// A temporary smoke-test page; replace after client design approval.
export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Foundation" });

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-1 flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10">
        <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
        <p className="mt-3 leading-relaxed text-muted">{t("description")}</p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <nav aria-label={t("language")}>
            <div className="flex flex-wrap gap-2">
              {routing.locales.map((option) => (
                <Link
                  key={option}
                  href="/"
                  locale={option}
                  lang={option}
                  aria-current={option === locale ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=page]:border-focus"
                >
                  {option === "ar" ? "العربية" : "English"}
                </Link>
              ))}
            </div>
          </nav>
          <ThemeSwitcher />
        </div>
      </div>
    </main>
  );
}
