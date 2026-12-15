"use client";

import Image from "next/image";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import type { SiteAbout } from "@/lib/content/types";
import { useReveal } from "@/hooks/use-reveal";
import { sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function About({ about }: { about: SiteAbout }) {
  const ref = useReveal<HTMLDivElement>();
  const fit = resolveImageFit(about.imageFit);
  const position = resolveImagePosition(about.imagePosition);

  return (
    <section id="nang-luc" className="relative py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-[1.05fr_0.95fr] md:gap-16 md:px-8">
        <div ref={ref} className="reveal">
          <p className="section-kicker">{about.kicker}</p>
          <h2 className="section-title">{about.title}</h2>
          <div className="industrial-rule" />
          <p className="mt-5 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground md:text-base">
            {about.body}
          </p>
          <ul className="mt-8 space-y-3 text-sm text-steel md:text-[0.95rem]">
            {about.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand" aria-hidden />
                {bullet}
              </li>
            ))}
          </ul>
        </div>

        <div
          className={cn(
            "relative aspect-[5/4] overflow-hidden border border-border md:aspect-[4/5]",
            imageFrameSurfaceClass(fit),
          )}
        >
          <Image
            src={sanitizeSrc(about.image, "/images/about-capability.jpg")}
            alt={about.imageAlt}
            fill
            sizes="(max-width: 768px) 100vw, 45vw"
            className={imageObjectClassName(fit)}
            style={{ objectPosition: position }}
          />
        </div>
      </div>
    </section>
  );
}
