"use client";

import type { Lang } from "@/lib/i18n/dictionary";
import { LanguageProvider } from "@/lib/i18n/language-provider";
import type { ReactNode } from "react";

export function SiteShell({
  children,
  initialLang = "vi",
}: {
  children: ReactNode;
  initialLang?: Lang;
}) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <div className="site-v2">{children}</div>
    </LanguageProvider>
  );
}
