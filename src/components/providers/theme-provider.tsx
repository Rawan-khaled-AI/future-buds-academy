"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useServerInsertedHTML } from "next/navigation";

type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "future-buds-theme";
const THEME_EVENT = "future-buds-theme-change";

let fallbackTheme: ThemePreference = "system";

function isTheme(value: unknown): value is ThemePreference {
  return (
    value === "light" ||
    value === "dark" ||
    value === "system"
  );
}

function getPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : "system";
  } catch {
    return fallbackTheme;
  }
}

function getServerPreference(): ThemePreference {
  return "system";
}

function applyTheme(preference: ThemePreference) {
  const resolvedTheme =
    preference === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : preference;

  const root = document.documentElement;

  root.classList.remove("light", "dark");
  root.classList.add(resolvedTheme);
  root.style.colorScheme = resolvedTheme;
}

function setTheme(value: string) {
  if (!isTheme(value)) return;

  fallbackTheme = value;

  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Keep the preference in memory if storage is unavailable.
  }

  applyTheme(value);
  window.dispatchEvent(new Event(THEME_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useThemePreference() {
  const theme = useSyncExternalStore(
    subscribe,
    getPreference,
    getServerPreference,
  );

  return { theme, setTheme };
}

const themeScript = `
(function () {
  var theme = "system";

  try {
    var saved = localStorage.getItem("future-buds-theme");

    if (saved === "light" || saved === "dark" || saved === "system") {
      theme = saved;
    }
  } catch {}

  var resolved = theme === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light")
    : theme;

  var root = document.documentElement;

  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
})();
`;

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;

    inserted.current = true;

    return (
      <script
        id="future-buds-theme-init"
        dangerouslySetInnerHTML={{ __html: themeScript }}
      />
    );
  });

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)",
    );

    const sync = () => applyTheme(getPreference());

    sync();

    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    window.addEventListener(THEME_EVENT, sync);

    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  return children;
}