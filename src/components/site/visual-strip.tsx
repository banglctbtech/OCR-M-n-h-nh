"use client";

import Image from "next/image";
import { useMemo } from "react";
import {
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import { pickLocalized } from "@/lib/content/localize";
import type { SiteSolution } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { sanitizeSrc } from "@/lib/safe-url";

/**
 * Distinct local assets — intentionally NOT about-capability / hero /
 * service-machining-cnc (those appear in Hero, Capabilities, Solutions lead).
 */
const FALLBACK_FRAMES = [
  {
    src: "/images/solutions/solution-conveyor.jpg",
    alt: "Conveyor and material handling system",
    labelVi: "Băng tải & xử lý vật liệu",
    labelEn: "Conveyor & material handling",
    position: "center",
  },
  {
    src: "/images/solutions/solution-agv-amr.jpg",
    alt: "AGV AMR industrial logistics cell",
    labelVi: "AGV / AMR logistics",
    labelEn: "AGV / AMR logistics",
    position: "center 40%",
  },
  {
    src: "/images/projects/jig-fixture.jpg",
    alt: "Precision jig and fixture on workbench",
    labelVi: "Jig & fixture chính xác",
    labelEn: "Precision jig & fixture",
    position: "center 35%",
  },
] as const;

type Frame = {
  key: string;
  src: string;
  alt: string;
  labelVi: string;
  labelEn: string;
  position: string;
};

/** Mid-page photographic bridge — storytelling between solutions and capabilities */
export function VisualStrip({
  solutions = [],
}: {
  solutions?: SiteSolution[];
}) {
  const { lang } = useLanguage();

  const frames = useMemo(() => {
    const fromCms: Frame[] = solutions
      .filter((s) => s.showInVisualStrip)
      .map((s) => ({
        key: s.id,
        src: sanitizeSrc(s.image),
        alt: s.imageAlt || pickLocalized(s, "vi"),
        labelVi: s.titleVi,
        labelEn: s.titleEn || s.titleVi,
        position:
          s.imagePosition !== undefined && s.imagePosition !== null
            ? resolveImagePosition(s.imagePosition)
            : resolveImageFit(s.imageFit) === "contain"
              ? "center"
              : "center",
      }));

    // Prefer distinct CMS frames; pad with curated fallbacks that don't
    // duplicate already-selected image paths.
    const usedSrc = new Set(fromCms.map((f) => f.src));
    const padded = [...fromCms];
    for (const fallback of FALLBACK_FRAMES) {
      if (padded.length >= 3) break;
      if (usedSrc.has(fallback.src)) continue;
      padded.push({
        key: `fallback-${fallback.src}`,
        src: fallback.src,
        alt: fallback.alt,
        labelVi: fallback.labelVi,
        labelEn: fallback.labelEn,
        position: fallback.position,
      });
      usedSrc.add(fallback.src);
    }
    return padded.slice(0, 3);
  }, [solutions]);

  return (
    <section className="bg-navy">
      {/* Mobile: stacked editorial frames. Tablet: 3-up with taller crop. Desktop: sweep. */}
      <div className="grid border-y border-[#35566F]/40 md:grid-cols-3">
        {frames.map((frame, i) => (
          <figure
            key={frame.key}
            className="group relative aspect-[16/10] overflow-hidden border-b border-[#35566F]/40 last:border-b-0 md:aspect-[5/4] md:border-r md:border-b-0 md:last:border-r-0 xl:aspect-[16/11]"
          >
            <Image
              src={frame.src}
              alt={frame.alt}
              fill
              loading="eager"
              sizes="(max-width: 768px) 100vw, 33vw"
              className="img-industrial object-cover transition duration-700 group-hover:scale-[1.03]"
              style={{ objectPosition: frame.position }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-5">
              <span className="font-mono text-[0.65rem] tracking-[0.18em] text-tb-accent-bright">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="max-w-[70%] text-right text-sm font-medium text-pretty text-white">
                {lang === "en" ? frame.labelEn : frame.labelVi}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
