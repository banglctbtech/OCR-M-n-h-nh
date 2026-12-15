"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { LanguageToggle, useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

const LINKS = [
  { hash: "#giai-phap", key: "solutions" as const },
  { hash: "#nang-luc", key: "capabilities" as const },
  { hash: "#nganh", key: "industries" as const },
  { hash: "#du-an", key: "projects" as const },
  { hash: "#quy-trinh", key: "process" as const },
  { hash: "#contact", key: "contact" as const },
];

export function SiteNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);
  const homeHref = isHome ? "#top" : "/";
  const contactHref = sectionHref("#contact");

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[#35566F]/45 bg-[#10243A] text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:h-[4.5rem] md:gap-4 md:px-8 xl:h-[4.75rem]">
          <a href={homeHref} aria-label="TBTech" className="min-w-0 shrink">
            <BrandLogo
              variant="onDark"
              size="md"
              className="max-md:[&_img]:h-8 xl:[&_img]:h-10"
            />
          </a>

          {/* Full link row from laptop (1280+) — avoids crowding EN CTA + 6 links at mid widths */}
          <nav className="hidden min-w-0 items-center xl:flex xl:gap-0.5">
            {LINKS.map((link) => (
              <a
                key={link.hash}
                href={sectionHref(link.hash)}
                className="whitespace-nowrap px-2.5 py-2 text-[0.74rem] font-medium tracking-[0.03em] text-white/78 transition hover:text-white 2xl:px-3"
              >
                {t.nav[link.key]}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 md:gap-2.5">
            <LanguageToggle className="text-white" />
            {/* Header CTA from laptop up — tablet/mobile use drawer + sticky bar */}
            <a
              href={contactHref}
              className="cta-primary hidden h-11 shrink-0 whitespace-nowrap px-4 xl:inline-flex xl:px-5"
            >
              {t.nav.cta}
            </a>
            <button
              type="button"
              className="inline-flex h-11 min-w-11 items-center justify-center border border-white/35 px-3.5 text-[0.7rem] font-medium tracking-[0.14em] uppercase xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-drawer"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? t.nav.close : t.nav.menu}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-drawer"
        hidden={!open}
        className={cn(
          "fixed inset-0 z-30 bg-[#10243A] pt-20 text-white xl:hidden",
          open ? "block" : "hidden",
        )}
      >
        <div className="mx-auto flex max-w-6xl flex-col px-5 py-4">
          {LINKS.map((link) => (
            <a
              key={link.hash}
              href={sectionHref(link.hash)}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center border-b border-white/10 py-3.5 text-base font-medium tracking-wide"
            >
              {t.nav[link.key]}
            </a>
          ))}
          <a
            href={contactHref}
            onClick={() => setOpen(false)}
            className="cta-primary mt-8 inline-flex w-full"
          >
            {t.nav.cta}
          </a>
        </div>
      </div>

      {/* Sticky conversion bar — mobile only; footer uses pb-28 clearance */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#35566F]/55 bg-[#10243A] px-3 py-3 md:hidden">
        <a href={contactHref} className="cta-primary flex w-full">
          {t.nav.cta}
        </a>
      </div>
    </>
  );
}
