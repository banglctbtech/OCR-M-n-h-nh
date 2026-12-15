import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import type { SiteContact, SiteHero } from "@/lib/content/types";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function Hero({
  hero,
  contact,
}: {
  hero: SiteHero;
  contact: SiteContact;
}) {
  const image = sanitizeSrc(hero.image);
  const primaryHref = sanitizeHref(hero.primaryCtaHref, "#bao-gia");
  const secondaryHref = sanitizeHref(hero.secondaryCtaHref, "#giai-phap");
  const fit = resolveImageFit(hero.imageFit);
  // Preserve legacy hero framing when position is unset.
  const position =
    hero.imagePosition !== undefined && hero.imagePosition !== null
      ? resolveImagePosition(hero.imagePosition)
      : "62% center";

  return (
    <section
      id="top"
      className="relative isolate min-h-[100svh] overflow-hidden text-white"
    >
      <div
        className={cn(
          "absolute inset-0 -z-10 overflow-hidden",
          imageFrameSurfaceClass(fit),
        )}
      >
        <Image
          src={image}
          alt={hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className={cn("animate-ken", imageObjectClassName(fit))}
          style={{ objectPosition: position }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-steel-deep/92 via-steel-deep/72 to-steel-deep/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-steel-deep/80 via-transparent to-steel-deep/40" />
        <div className="absolute inset-y-0 left-0 w-[58%] max-w-3xl bg-gradient-to-r from-steel-deep/50 to-transparent" />
      </div>

      <SiteHeader contact={contact} />

      <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 md:justify-center md:px-8 md:pb-24 md:pt-20">
        <div className="max-w-2xl">
          <p className="animate-rise font-display text-5xl font-semibold tracking-[0.02em] text-white sm:text-6xl md:text-7xl">
            {hero.brandName}
          </p>
          <p className="animate-rise-delay-1 mt-2 font-mono text-xs font-medium tracking-[0.35em] text-brand uppercase md:text-sm">
            {hero.brandTag}
          </p>
          <h1 className="animate-rise-delay-2 mt-8 font-display text-2xl leading-snug font-semibold tracking-wide text-balance text-white sm:text-3xl md:text-[2.35rem] md:leading-tight">
            {hero.headline}
          </h1>
          <p className="animate-rise-delay-3 mt-4 max-w-xl text-base leading-relaxed text-white/88 md:text-lg">
            {hero.supporting}
          </p>
          <div className="animate-rise-delay-3 mt-9 flex flex-wrap items-center gap-3">
            <a
              href={primaryHref}
              className="inline-flex h-12 items-center justify-center bg-brand px-7 text-sm font-semibold tracking-wide text-white shadow-[0_10px_30px_-12px_rgba(31,122,77,0.7)] transition hover:bg-brand-deep"
            >
              {hero.primaryCtaLabel}
            </a>
            <a
              href={secondaryHref}
              className="inline-flex h-12 items-center justify-center border border-white/55 bg-white/5 px-7 text-sm font-medium text-white backdrop-blur-sm transition hover:border-white hover:bg-white/12"
            >
              {hero.secondaryCtaLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
