"use client";

import Image from "next/image";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import {
  pickLocalized,
  pickLocalizedBody,
} from "@/lib/content/localize";
import type { SiteAbout, SiteCapability } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function CapabilitiesSection({
  about,
  capabilities = [],
}: {
  about: SiteAbout;
  capabilities?: SiteCapability[];
}) {
  const { lang, t } = useLanguage();
  const fit = resolveImageFit(about.imageFit);
  /** Prefer CMS position; fall back to upper-center so faces/hands stay in frame */
  const position =
    about.imagePosition !== undefined && about.imagePosition !== null
      ? resolveImagePosition(about.imagePosition)
      : "center 28%";

  const items =
    capabilities.length > 0
      ? capabilities
      : t.capabilities.items.map((item, index) => ({
          id: `dict-${index}`,
          titleVi: item.title,
          titleEn: item.title,
          bodyVi: item.body,
          bodyEn: item.body,
        }));

  return (
    <section id="nang-luc" className="section-y bg-navy text-white">
      <div className="site-shell-pad">
        <div className="grid gap-10 md:grid-cols-12 md:items-start md:gap-8 xl:gap-12">
          <div className="min-w-0 md:col-span-7">
            <p className="max-w-full font-mono text-[0.65rem] tracking-[0.16em] text-balance break-words text-tb-accent-bright uppercase sm:tracking-[0.22em] xl:tracking-[0.28em]">
              {t.capabilities.index} · {t.capabilities.kicker}
            </p>
            <h2 className="mt-4 max-w-[16ch] font-display text-[1.75rem] font-semibold tracking-[-0.02em] text-pretty md:text-[2.2rem] md:leading-[1.08] xl:text-[2.55rem]">
              {lang === "vi" ? about.title : t.capabilities.title}
            </h2>
            <div className="mt-5 h-px w-12 bg-tb-accent-bright md:mt-6" />
            <p className="mt-5 max-w-xl text-[0.98rem] leading-[1.7] text-white/75 md:mt-6 md:text-[1.05rem]">
              {lang === "vi"
                ? about.body
                : "Requirement analysis through commissioning — mechanical, electrical, and PLC ownership in one accountable engineering chain."}
            </p>
            {lang === "vi" ? (
              <ul className="mt-6 space-y-2.5 text-sm text-white/80">
                {about.bullets.map((b) => (
                  <li key={b} className="flex gap-3">
                    <span className="mt-2 h-1 w-1 shrink-0 bg-tb-accent-bright" />
                    <span className="min-w-0 text-pretty">{b}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <ol className="mt-10 grid border border-[#35566F]/55 sm:grid-cols-2 md:mt-12">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className="min-w-0 border-b border-[#35566F]/45 p-4 sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0 md:p-5 xl:p-6"
                >
                  <p className="font-mono text-[0.7rem] tracking-[0.18em] text-tb-accent-bright">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-pretty md:text-lg">
                    {pickLocalized(item, lang)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">
                    {pickLocalizedBody(item, lang)}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="min-w-0 md:col-span-5 md:sticky md:top-28 md:self-start">
            <div
              className={cn(
                "frame-arch relative aspect-[4/5] overflow-hidden border border-[#35566F]/50 md:aspect-[3/4] xl:aspect-[4/5]",
                imageFrameSurfaceClass(fit),
              )}
            >
              <Image
                src={sanitizeSrc(about.image, "/images/about-capability.jpg")}
                alt={about.imageAlt}
                fill
                loading="eager"
                sizes="(max-width: 768px) 100vw, 40vw"
                className={cn("img-industrial", imageObjectClassName(fit))}
                style={{ objectPosition: position }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/55 to-transparent" />
            </div>

            <div className="mt-5 border border-[#35566F]/55 bg-[#0c1c2e] p-5 md:p-6">
              <p className="font-mono text-[0.65rem] tracking-[0.2em] text-tb-accent-bright uppercase">
                Workshop scope
              </p>
              <p className="mt-3 text-sm leading-relaxed text-pretty text-white/80">
                {lang === "vi"
                  ? "Xưởng Thạch Bích khoảng 1.300 m² — khảo sát hiện trường, thiết kế cơ·điện·PLC, gia công lắp ráp và commissioning tại nhà máy."
                  : "TBTech workshop ~1,300 m² — site survey, mechanical/electrical/PLC design, fabrication, and on-plant commissioning."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
