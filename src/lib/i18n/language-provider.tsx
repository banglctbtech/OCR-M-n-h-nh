"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dictionary, type Dictionary, type Lang } from "@/lib/i18n/dictionary";

type LanguageContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "tbtech_lang";

function readInitialLang(fallback: Lang = "vi"): Lang {
  if (typeof window === "undefined") return fallback;
  const fromQuery = new URLSearchParams(window.location.search).get("lang");
  if (fromQuery === "en" || fromQuery === "vi") return fromQuery;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "vi") return stored;
  } catch {
    /* ignore */
  }
  return fallback;
}

export function LanguageProvider({
  children,
  initialLang = "vi",
}: {
  children: ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLangState(readInitialLang(initialLang));
    setReady(true);
  }, [initialLang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    const url = new URL(window.location.href);
    url.searchParams.set("lang", next);
    window.history.replaceState({}, "", url.toString());
    document.documentElement.lang = next;
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
  }, [lang, ready]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: dictionary[lang],
    }),
    [lang, setLang],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      className={className}
      role="group"
      aria-label={t.footer.language}
    >
      <div className="inline-flex border border-current/25 font-mono text-[0.7rem] tracking-[0.14em] uppercase">
        <button
          type="button"
          aria-pressed={lang === "vi"}
          onClick={() => setLang("vi")}
          className={
            lang === "vi"
              ? "inline-flex h-11 min-w-11 items-center justify-center bg-tb-accent px-3 text-white"
              : "inline-flex h-11 min-w-11 items-center justify-center px-3 opacity-80 transition hover:opacity-100"
          }
        >
          VI
        </button>
        <button
          type="button"
          aria-pressed={lang === "en"}
          onClick={() => setLang("en")}
          className={
            lang === "en"
              ? "inline-flex h-11 min-w-11 items-center justify-center bg-tb-accent px-3 text-white"
              : "inline-flex h-11 min-w-11 items-center justify-center px-3 opacity-80 transition hover:opacity-100"
          }
        >
          EN
        </button>
      </div>
    </div>
  );
}
