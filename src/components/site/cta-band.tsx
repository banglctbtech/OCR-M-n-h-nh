"use client";

import { ZaloLink } from "@/components/zalo-link";
import type { SiteContact } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";

export function CtaBand({ contact }: { contact: SiteContact }) {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden bg-navy py-14 text-white md:py-20 xl:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(52,199,116,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(52,199,116,0.3) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="site-shell-pad relative">
        <div className="grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-end md:gap-10 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="min-w-0">
            <p className="max-w-full font-mono text-[0.65rem] tracking-[0.16em] text-balance break-words text-tb-accent-bright uppercase sm:tracking-[0.22em] xl:tracking-[0.28em]">
              {t.ctaBand.index} · Partnership
            </p>
            <h2 className="mt-4 max-w-[18ch] font-display text-[1.75rem] font-semibold tracking-[-0.02em] text-pretty md:text-[2.2rem] md:leading-[1.08] xl:text-[2.65rem]">
              {t.ctaBand.title}
            </h2>
            <p className="mt-4 max-w-2xl text-[0.98rem] leading-[1.7] text-white/75 md:mt-5 md:text-[1.05rem]">
              {t.ctaBand.body}
            </p>
          </div>

          <div className="flex w-full min-w-0 flex-col gap-2.5">
            <a href="#contact" className="cta-primary inline-flex w-full justify-center text-center">
              {t.ctaBand.primary}
            </a>
            <a
              href={`tel:${contact.phoneTel}`}
              className="inline-flex h-12 min-h-11 w-full items-center justify-center border border-white/30 px-4 text-sm text-white transition hover:border-white"
            >
              {t.ctaBand.hotline}: {contact.phoneDisplay}
            </a>
            <ZaloLink
              contact={contact}
              className="inline-flex h-12 min-h-11 w-full items-center justify-center border border-white/30 px-4 text-sm text-white transition hover:border-white"
            >
              {t.ctaBand.zalo}
            </ZaloLink>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex h-12 min-h-11 w-full items-center justify-center border border-white/30 px-4 text-sm text-white transition hover:border-white"
            >
              {t.ctaBand.email}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
