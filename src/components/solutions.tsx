"use client";

import Image from "next/image";
import { useState } from "react";
import type { SiteSolution } from "@/lib/content/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import { useReveal } from "@/hooks/use-reveal";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

function SolutionCard({
  solution,
  index,
  onOpen,
}: {
  solution: SiteSolution;
  index: number;
  onOpen: () => void;
}) {
  const ref = useReveal<HTMLElement>();
  const fit = resolveImageFit(solution.imageFit);
  const position = resolveImagePosition(solution.imagePosition);

  return (
    <article
      id={solution.id}
      ref={ref}
      className="reveal group flex flex-col overflow-hidden border border-border/80 bg-card transition duration-300 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[0_22px_48px_-30px_rgba(12,22,29,0.5)]"
      style={{ transitionDelay: `${(index % 4) * 70}ms` }}
    >
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full flex-col text-left"
      >
        <div
          className={cn(
            "relative aspect-[16/10] overflow-hidden",
            imageFrameSurfaceClass(fit),
          )}
        >
          <Image
            src={sanitizeSrc(solution.image)}
            alt={solution.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={cn(
              imageObjectClassName(fit),
              fit === "cover" &&
                "transition duration-700 group-hover:scale-[1.04]",
            )}
            style={{ objectPosition: position }}
          />
          <span className="absolute top-3 left-3 bg-steel-deep/80 px-2.5 py-1 font-mono text-[0.65rem] tracking-[0.16em] text-white uppercase backdrop-blur-sm">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5 md:p-6">
          <h3 className="font-display text-lg font-semibold tracking-wide text-steel text-balance md:text-[1.15rem]">
            {solution.titleVi}
          </h3>
          <p className="font-mono text-[0.68rem] font-medium tracking-[0.12em] text-brand-deep uppercase">
            {solution.titleEn}
          </p>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {solution.copy}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-steel">
            {solution.bullets.slice(0, 3).map((bullet) => (
              <li key={bullet} className="flex gap-2">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand"
                  aria-hidden
                />
                <span className="leading-snug">{bullet}</span>
              </li>
            ))}
          </ul>
          <span className="mt-auto pt-4 text-sm font-semibold text-brand-deep transition group-hover:underline">
            Xem chi tiết / báo giá
          </span>
        </div>
      </button>
    </article>
  );
}

export function Solutions({ solutions }: { solutions: SiteSolution[] }) {
  const headingRef = useReveal<HTMLDivElement>();
  const [active, setActive] = useState<SiteSolution | null>(null);

  return (
    <section id="giai-phap" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div ref={headingRef} className="reveal max-w-2xl">
          <p className="section-kicker">Các dòng giải pháp</p>
          <h2 className="section-title">
            Năng lực chuyên sâu theo từng hạng mục nhà máy
          </h2>
          <div className="industrial-rule" />
          <p className="mt-5 text-muted-foreground md:text-[1.02rem]">
            {solutions.length} hạng mục từ gia công chính xác đến tự động hóa
            end-of-line, AGV/AMR và cell ngành — chọn đúng giải pháp, nhận báo
            giá đúng phạm vi.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {solutions.map((solution, index) => (
            <SolutionCard
              key={solution.id}
              solution={solution}
              index={index}
              onOpen={() => setActive(solution)}
            />
          ))}
        </div>
      </div>

      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <DialogContent
          className="max-h-[90vh] overflow-y-auto rounded-none border border-border bg-card p-0 sm:max-w-2xl"
          showCloseButton
        >
          {active ? (
            <>
              <div
                className={cn(
                  "relative aspect-[16/9] w-full overflow-hidden",
                  imageFrameSurfaceClass(resolveImageFit(active.imageFit)),
                )}
              >
                <Image
                  src={sanitizeSrc(active.image)}
                  alt={active.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 672px"
                  className={imageObjectClassName(
                    resolveImageFit(active.imageFit),
                  )}
                  style={{
                    objectPosition: resolveImagePosition(active.imagePosition),
                  }}
                />
              </div>
              <div className="space-y-4 p-5 md:p-7">
                <DialogHeader className="gap-2 text-left">
                  <p className="font-mono text-[0.7rem] tracking-[0.14em] text-brand-deep uppercase">
                    {active.titleEn}
                  </p>
                  <DialogTitle className="font-display text-2xl font-semibold tracking-wide text-steel text-balance">
                    {active.titleVi}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-muted-foreground md:text-[0.95rem]">
                    {active.copy}
                  </DialogDescription>
                </DialogHeader>
                <ul className="space-y-2.5 text-sm text-steel">
                  {active.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand"
                        aria-hidden
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={sanitizeHref(`/?service=${encodeURIComponent(active.id)}#bao-gia`)}
                    className="inline-flex h-11 items-center justify-center bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-deep"
                    onClick={() => setActive(null)}
                  >
                    Yêu cầu báo giá giải pháp này
                  </a>
                  <button
                    type="button"
                    className={cn(
                      "inline-flex h-11 items-center justify-center border border-border px-5 text-sm font-medium text-steel transition hover:border-steel/40",
                    )}
                    onClick={() => setActive(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
