"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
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
import {
  pickLocalized,
  pickLocalizedBullets,
  pickLocalizedCopy,
  pickLocalizedName,
} from "@/lib/content/localize";
import type { SiteProject, SiteSolution } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { pillarForSolutionId, type PillarId } from "@/lib/solutions-pillars";
import { buildRfqHref } from "@/lib/rfq-deeplink";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

function projectLinkedToSolution(
  project: SiteProject,
  solutionId: string,
): boolean {
  if (project.solutionIds?.includes(solutionId)) return true;
  return project.category === solutionId;
}

export function SolutionsSection({
  solutions,
  projects = [],
}: {
  solutions: SiteSolution[];
  projects?: SiteProject[];
}) {
  const { lang, t } = useLanguage();
  const [pillar, setPillar] = useState<"all" | PillarId>("all");
  const [active, setActive] = useState<SiteSolution | null>(null);

  const visible = useMemo(() => {
    if (pillar === "all") return solutions;
    return solutions.filter(
      (s) => pillarForSolutionId(s.id, s.pillarId) === pillar,
    );
  }, [pillar, solutions]);

  const relatedProjects = useMemo(() => {
    if (!active) return [];
    return projects
      .filter((p) => projectLinkedToSolution(p, active.id))
      .slice(0, 4);
  }, [active, projects]);

  const lead = visible[0] ?? null;
  const rest = visible.slice(1);

  return (
    <section id="giai-phap" className="section-y border-b border-navy/10 bg-white">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="max-w-2xl min-w-0">
          <p className="section-kicker">
            {t.solutions.index} · {t.solutions.kicker}
          </p>
          <h2 className="section-title">{t.solutions.title}</h2>
          <div className="industrial-rule" />
          <p className="section-lead">{t.solutions.lead}</p>
        </div>

        <div className="chip-rail mt-8" role="tablist">
          <FilterChip
            active={pillar === "all"}
            onClick={() => setPillar("all")}
            label={t.solutions.all}
          />
          {t.solutions.pillars.map((p) => (
            <FilterChip
              key={p.id}
              active={pillar === p.id}
              onClick={() => setPillar(p.id as PillarId)}
              label={p.label}
            />
          ))}
        </div>

        {lead ? (
          <div className="mt-10 grid gap-5 md:grid-cols-[1.1fr_0.9fr] md:gap-5 xl:grid-cols-[1.15fr_0.85fr] xl:gap-6">
            <button
              type="button"
              onClick={() => setActive(lead)}
              className="group grid min-w-0 overflow-hidden border border-navy/12 bg-mist2 text-left transition hover:border-tb-accent/50 md:grid-cols-1 xl:grid-cols-2"
            >
              <div
                className={cn(
                  "frame-arch relative aspect-[16/10] md:aspect-[16/11] xl:aspect-auto xl:min-h-[320px]",
                  imageFrameSurfaceClass(resolveImageFit(lead.imageFit)),
                )}
              >
                <Image
                  loading="eager"
                  src={sanitizeSrc(lead.image)}
                  alt={lead.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className={cn(
                    "img-industrial",
                    imageObjectClassName(resolveImageFit(lead.imageFit)),
                    resolveImageFit(lead.imageFit) === "cover" &&
                      "transition duration-700 group-hover:scale-[1.03]",
                  )}
                  style={{
                    objectPosition: resolveImagePosition(lead.imagePosition),
                  }}
                />
              </div>
              <div className="flex flex-col justify-center gap-3 p-6 md:p-8">
                <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-deep uppercase">
                  {pickLocalized(lead, lang)}
                </p>
                <h3 className="font-display text-2xl font-semibold text-navy text-balance">
                  {pickLocalized(lead, lang)}
                </h3>
                <p className="text-sm leading-relaxed text-charcoal/75">
                  {pickLocalizedCopy(lead, lang)}
                </p>
                <span className="mt-2 text-sm font-semibold text-steel-blue group-hover:text-tb-accent-deep">
                  {t.solutions.detail}
                </span>
              </div>
            </button>

            <div className="grid min-w-0 gap-4 md:grid-cols-1">
              {rest.slice(0, 3).map((solution, index) => (
                <button
                  key={solution.id}
                  type="button"
                  onClick={() => setActive(solution)}
                  className="group flex gap-4 border border-navy/12 bg-white p-3 text-left transition hover:border-tb-accent/40"
                >
                  <div
                    className={cn(
                      "relative h-24 w-28 shrink-0 overflow-hidden",
                      imageFrameSurfaceClass(
                        resolveImageFit(solution.imageFit),
                      ),
                    )}
                  >
                    <Image
                      loading="eager"
                      src={sanitizeSrc(solution.image)}
                      alt={solution.imageAlt}
                      fill
                      sizes="112px"
                      className={cn(
                        "img-industrial",
                        imageObjectClassName(resolveImageFit(solution.imageFit)),
                      )}
                      style={{
                        objectPosition: resolveImagePosition(
                          solution.imagePosition,
                        ),
                      }}
                    />
                  </div>
                  <div className="min-w-0 py-1">
                    <p className="font-mono text-[0.6rem] tracking-[0.14em] text-steel-blue uppercase">
                      {String(index + 2).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-navy">
                      {pickLocalized(solution, lang)}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-charcoal/70">
                      {pickLocalizedCopy(solution, lang)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {rest.length > 3 ? (
          <div
            className={cn(
              "mt-5 grid gap-4",
              rest.length - 3 >= 4
                ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
                : rest.length - 3 === 3
                  ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                  : rest.length - 3 === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1",
            )}
          >
            {rest.slice(3).map((solution) => (
              <button
                key={solution.id}
                type="button"
                onClick={() => setActive(solution)}
                className="group overflow-hidden border border-navy/12 bg-white text-left transition hover:border-tb-accent/40"
              >
                <div
                  className={cn(
                    "relative aspect-[16/10]",
                    imageFrameSurfaceClass(resolveImageFit(solution.imageFit)),
                  )}
                >
                  <Image
                    loading="eager"
                    src={sanitizeSrc(solution.image)}
                    alt={solution.imageAlt}
                    fill
                    sizes="25vw"
                    className={cn(
                      "img-industrial",
                      imageObjectClassName(resolveImageFit(solution.imageFit)),
                    )}
                    style={{
                      objectPosition: resolveImagePosition(
                        solution.imagePosition,
                      ),
                    }}
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-base font-semibold text-navy">
                    {pickLocalized(solution, lang)}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <DialogContent
          className="max-h-[90vh] overflow-y-auto rounded-none border border-navy/15 bg-white p-0 sm:max-w-2xl"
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
                  loading="eager"
                  src={sanitizeSrc(active.image)}
                  alt={active.imageAlt}
                  fill
                  sizes="672px"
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
                  <p className="font-mono text-[0.7rem] tracking-[0.14em] text-tb-accent-deep uppercase">
                    {active.titleEn || active.titleVi}
                  </p>
                  <DialogTitle className="font-display text-2xl font-semibold text-navy">
                    {pickLocalized(active, lang)}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-charcoal/75">
                    {pickLocalizedCopy(active, lang)}
                  </DialogDescription>
                </DialogHeader>
                <ul className="space-y-2 text-sm text-charcoal">
                  {pickLocalizedBullets(active, lang).map((bullet) => (
                    <li key={bullet} className="flex gap-2.5">
                      <span className="mt-2 h-1 w-1 shrink-0 bg-tb-accent" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                {relatedProjects.length > 0 ? (
                  <div className="border-t border-navy/10 pt-4">
                    <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-deep uppercase">
                      {lang === "en" ? "Related projects" : "Dự án liên quan"}
                    </p>
                    <ul className="mt-3 space-y-2">
                      {relatedProjects.map((project) => (
                        <li key={project.id} className="text-sm text-charcoal">
                          <Link
                            href={`/du-an/${project.id}`}
                            className="font-medium text-navy hover:text-tb-accent-deep"
                            onClick={() => setActive(null)}
                          >
                            {pickLocalizedName(project, lang)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={sanitizeHref(
                      buildRfqHref({
                        service: active.id,
                        note:
                          lang === "en"
                            ? `Solution interest: ${pickLocalized(active, "en")}`
                            : `Quan tâm giải pháp: ${pickLocalized(active, "vi")}`,
                      }),
                    )}
                    className="cta-primary inline-flex h-11 px-5"
                    onClick={() => setActive(null)}
                  >
                    {t.solutions.quote}
                  </a>
                  <Link
                    href={`/giai-phap/${active.id}`}
                    className="inline-flex h-11 items-center border border-navy/25 px-4 text-sm font-medium text-navy transition hover:border-tb-accent hover:text-tb-accent-deep"
                    onClick={() => setActive(null)}
                  >
                    {lang === "en" ? "View details →" : "Xem chi tiết →"}
                  </Link>
                  <button
                    type="button"
                    className="inline-flex h-11 items-center border border-navy/20 px-5 text-sm"
                    onClick={() => setActive(null)}
                  >
                    {t.solutions.close}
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

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center border px-3.5 py-2.5 text-sm font-medium tracking-wide whitespace-nowrap transition",
        active
          ? "border-navy bg-navy text-white"
          : "border-navy/15 bg-white text-charcoal hover:border-tb-accent/50",
      )}
    >
      {label}
    </button>
  );
}
