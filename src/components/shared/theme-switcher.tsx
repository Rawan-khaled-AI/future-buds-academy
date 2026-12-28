"use client";

import { useTranslations } from "next-intl";
import { useThemePreference } from "@/components/providers/theme-provider";

export function ThemeSwitcher() {
  const t = useTranslations("Theme");
  const { resolvedTheme, setTheme } = useThemePreference();
  const dark = resolvedTheme === "dark";
  const nextTheme = dark ? "light" : "dark";
  const label = t(dark ? "switchToLight" : "switchToDark");

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      disabled={resolvedTheme === null}
      onClick={() => setTheme(nextTheme)}
    >
      <svg className="theme-sun" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M19.07 4.93l-1.42 1.42m-11.3 11.3-1.42 1.42"/>
      </svg>
      <svg className="theme-moon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/>
      </svg>
    </button>
  );
}
