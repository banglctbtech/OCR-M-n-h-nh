"use client";

import Image from "next/image";
import { useMemo } from "react";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import { pickLocalized } from "@/lib/content/localize";
import type { SiteHero, SiteSolution } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function HeroSection({
  hero,
  solutions = [],
}: {
  hero: SiteHero;
  solutions?: SiteSolution[];
}) {
  const { lang, t } = useLanguage();
  const fit = resolveImageFit(hero.imageFit);
  const position =
    hero.imagePosition !== undefined && hero.imagePosition !== null
      ? resolveImagePosition(hero.imagePosition)
      : "58% center";

  const headline = lang === "en" ? t.hero.headline : hero.headline;
  const supporting = lang === "en" ? t.hero.supporting : hero.supporting;
  const primaryLabel = lang === "en" ? t.hero.primaryCta : hero.primaryCtaLabel;
  const secondaryLabel =
    lang === "en" ? t.hero.secondaryCta : hero.secondaryCtaLabel;
  const primaryHref = sanitizeHref(
    lang === "en" ? "#contact" : hero.primaryCtaHref,
    "#contact",
  );
  const secondaryHref = sanitizeHref(
    lang === "en" ? "#giai-phap" : hero.secondaryCtaHref,
    "#giai-phap",
  );

  const scopeItems = useMemo(() => {
    const flagged = solutions
      .filter((s) => s.showInHeroScope)
      .slice(0, 4)
      .map((s) => pickLocalized(s, lang));
    if (flagged.length > 0) return flagged;
    const top = solutions.slice(0, 4).map((s) => pickLocalized(s, lang));
    if (top.length > 0) return top;
    return t.hero.scopeStrip;
  }, [solutions, lang, t.hero.scopeStrip]);

  return (
    <section
      id="top"
      className="relative isolate min-h-[100svh] overflow-hidden text-white xl:min-h-[100svh]"
    >
      <div
        className={`absolute inset-0 -z-10 overflow-hidden ${imageFrameSurfaceClass(fit)}`}
      >
        <Image
          src={sanitizeSrc(hero.image)}
          alt={hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className={cn(
            "img-industrial animate-ken",
            imageObjectClassName(fit),
          )}
          style={{ objectPosition: position }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(108deg, rgba(16,36,58,0.97) 0%, rgba(16,36,58,0.88) 34%, rgba(16,36,58,0.48) 58%, rgba(16,36,58,0.22) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(16,36,58,0.55) 0%, transparent 32%, rgba(16,36,58,0.55) 78%, rgba(16,36,58,0.94) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-[#10243A]/45 md:bg-[#10243A]/2 xl:bg-transparent" />
      </div>

      {/* Laptop 800px: tighter vertical rhythm so headline + CTAs + scope fit above the fold */}
      <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-24 pt-28 md:justify-center md:px-8 md:pb-16 md:pt-24 xl:pb-20 xl:pt-28">
        <div className="grid min-w-0 items-end gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] xl:gap-14">
          <div className="min-w-0 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 shrink-0 bg-tb-accent-bright" />
              <p className="font-mono text-[0.65rem] tracking-[0.22em] text-tb-accent-bright uppercase sm:tracking-[0.3em]">
                {hero.brandName} · {hero.brandTag}
              </p>
            </div>
            <h1 className="animate-rise-delay-1 mt-5 font-display text-[1.85rem] leading-[1.1] font-semibold tracking-[-0.025em] text-balance break-words sm:text-[2.15rem] md:mt-5 md:text-[2.55rem] md:leading-[1.06] xl:mt-6 xl:text-[3.05rem] xl:leading-[1.05]">
              {headline}
            </h1>
            <p className="animate-rise-delay-2 mt-4 max-w-xl text-[0.98rem] leading-[1.65] text-pretty text-white/90 md:mt-5 md:text-[1.02rem] md:leading-[1.7] xl:mt-6 xl:text-lg">
              {supporting}
            </p>
            <p className="animate-rise-delay-2 mt-3 max-w-xl text-[0.82rem] leading-relaxed text-pretty text-white/70 md:mt-3.5 md:text-sm xl:text-[0.95rem]">
              {t.hero.roleLine}
            </p>
            <div className="animate-rise-delay-3 mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-8 xl:mt-10">
              <a
                href={primaryHref}
                className="cta-primary inline-flex w-full min-w-0 sm:w-auto sm:min-w-[12.5rem]"
              >
                {primaryLabel}
              </a>
              <a href={secondaryHref} className="cta-secondary w-full sm:w-auto">
                {secondaryLabel}
              </a>
            </div>
          </div>

          <aside className="hidden min-w-0 border border-[#35566F]/60 bg-[#10243A] p-5 xl:block xl:p-6">
            <p className="font-mono text-[0.65rem] tracking-[0.22em] text-tb-accent-bright uppercase">
              Engineering scope
            </p>
            <ul className="mt-4 space-y-3.5 xl:mt-5 xl:space-y-4">
              {scopeItems.map((item, i) => (
                <li
                  key={`${item}-${i}`}
                  className="grid grid-cols-[2.5rem_1fr] gap-3 border-t border-white/10 pt-3.5 first:border-0 first:pt-0"
                >
                  <span className="font-mono text-sm text-tb-accent-bright">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm leading-snug text-pretty text-white/90">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        {/* Tablet / mobile scope strip — purposeful 2×2, not a squeezed aside */}
        <div className="animate-rise-delay-3 mt-8 grid grid-cols-2 border border-[#35566F]/60 bg-[#10243A] md:mt-10 xl:hidden">
          {scopeItems.map((item, i) => (
            <div
              key={`${item}-${i}`}
              className={cn(
                "min-w-0 px-3.5 py-3 md:px-4 md:py-3.5",
                i % 2 === 1 && "border-l border-[#35566F]/60",
                i >= 2 && "border-t border-[#35566F]/60",
              )}
            >
              <p className="font-mono text-[0.65rem] font-medium tracking-[0.16em] text-tb-accent-bright">
                {String(i + 1).padStart(2, "0")}
              </p>
              <p className="mt-1.5 text-[0.8rem] leading-snug text-pretty text-white md:text-sm">
                {item}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
