"use client";

import { useEffect } from "react";

const STORAGE_KEY = "lootix-theme";
const THEMES = ["classic", "kevin", "peixoto"];

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const apply = (value: string | null) => {
      const theme = value && THEMES.includes(value) ? value : "classic";
      document.body.dataset.lootixTheme = theme;
    };
    apply(localStorage.getItem(STORAGE_KEY));
    const onThemeChange = (event: Event) => apply((event as CustomEvent<string>).detail);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) apply(event.newValue);
    };
    window.addEventListener("lootix-theme-change", onThemeChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("lootix-theme-change", onThemeChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return <>{children}</>;
}
