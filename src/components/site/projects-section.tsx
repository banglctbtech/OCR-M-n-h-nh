"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ProjectReferencePrice,
  ProjectSpecsTable,
} from "@/components/site/project-specs";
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
  pickFilterLabel,
  pickLocalized,
  pickLocalizedName,
} from "@/lib/content/localize";
import type {
  SiteIndustry,
  SiteProject,
  SiteProjectFilter,
  SiteSolution,
} from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { parseVideoUrl } from "@/lib/media/video";
import { buildRfqHref } from "@/lib/rfq-deeplink";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

/** Prefer a non-machining lead so Section 07 featured photography
 *  does not echo the Section 03 machining CNC spark. */
function curateAllProjects(projects: SiteProject[]): SiteProject[] {
  if (projects.length <= 1) return projects;
  const preferredLead =
    projects.find(
      (p) =>
        !(p.solutionIds?.includes("gia-cong") || p.category === "gia-cong"),
    ) ?? projects[0];
  const rest = projects.filter((p) => p.id !== preferredLead.id);
  return [preferredLead, ...rest];
}

function projectMatchesFilter(project: SiteProject, filterId: string) {
  if (filterId === "all") return true;
  if (project.solutionIds?.includes(filterId)) return true;
  return project.category === filterId;
}

function primarySolutionId(project: SiteProject) {
  return (
    project.solutionIds?.[0] ||
    project.category ||
    project.quoteSolutionId ||
    project.quoteValue ||
    ""
  );
}

const ALL_PREVIEW_COUNT = 10; // 1 featured + 3 side + 6 grid

export function ProjectsSection({
  projects,
  filters,
  industries = [],
  solutions = [],
}: {
  projects: SiteProject[];
  filters: SiteProjectFilter[];
  industries?: SiteIndustry[];
  solutions?: SiteSolution[];
}) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState<SiteProject | null>(null);
  const [videoProject, setVideoProject] = useState<SiteProject | null>(null);

  const solutionTitleById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of solutions) {
      map[s.id] = pickLocalized(s, lang);
    }
    for (const f of filters) {
      if (f.id !== "all" && !map[f.id]) {
        map[f.id] = pickFilterLabel(f, lang);
      }
    }
    return map;
  }, [solutions, filters, lang]);

  const industryLabel = (project: SiteProject) => {
    if (project.industryIds?.length) {
      const labels = project.industryIds
        .map((id) => industries.find((i) => i.id === id))
        .filter(Boolean)
        .map((i) => pickLocalized(i!, lang));
      if (labels.length) return labels.join(" · ");
    }
    return project.industry;
  };

  const matching = useMemo(() => {
    if (filter === "all") return curateAllProjects(projects);
    return projects.filter((p) => projectMatchesFilter(p, filter));
  }, [filter, projects]);

  const canCollapse = filter === "all" && matching.length > ALL_PREVIEW_COUNT;
  const visible =
    canCollapse && !expanded
      ? matching.slice(0, ALL_PREVIEW_COUNT)
      : matching;

  const lead = visible[0] ?? null;
  const rest = visible.slice(1);
  const videoParsed = videoProject
    ? parseVideoUrl(videoProject.videoUrl)
    : null;

  return (
    <section id="du-an" className="section-y border-y border-navy/10 bg-white">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="max-w-2xl min-w-0">
          <p className="section-kicker">
            {t.projects.index} · {t.projects.kicker}
          </p>
          <h2 className="section-title">{t.projects.title}</h2>
          <div className="industrial-rule" />
          <p className="section-lead">{t.projects.lead}</p>
        </div>

        <div className="chip-rail mt-8" role="tablist">
          {filters.map((item) => {
            const selected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setFilter(item.id);
                  setExpanded(false);
                }}
                className={cn(
                  "inline-flex min-h-11 items-center border px-3.5 py-2.5 text-sm font-medium tracking-wide whitespace-nowrap transition",
                  selected
                    ? "border-navy bg-navy text-white"
                    : "border-navy/15 bg-white text-charcoal hover:border-tb-accent/50",
                )}
              >
                {pickFilterLabel(item, lang)}
              </button>
            );
          })}
        </div>

        {lead ? (
          <div className="mt-10 grid gap-5 md:grid-cols-[1.15fr_0.85fr] xl:grid-cols-[1.2fr_0.8fr]">
            <ProjectCard
              project={lead}
              label={
                solutionTitleById[primarySolutionId(lead)] ??
                primarySolutionId(lead)
              }
              industryLabel={industryLabel(lead)}
              featured
              watchLabel={t.projects.watchVideo}
              detailLabel={t.projects.detail}
              onOpen={() => setActive(lead)}
              onVideo={() => setVideoProject(lead)}
            />
            <div className="grid min-w-0 gap-4">
              {rest.slice(0, 3).map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  label={
                    solutionTitleById[primarySolutionId(project)] ??
                    primarySolutionId(project)
                  }
                  industryLabel={industryLabel(project)}
                  compact
                  watchLabel={t.projects.watchVideo}
                  detailLabel={t.projects.detail}
                  onOpen={() => setActive(project)}
                  onVideo={() => setVideoProject(project)}
                />
              ))}
            </div>
          </div>
        ) : null}

        {rest.length > 3 ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {rest.slice(3).map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                label={
                  solutionTitleById[primarySolutionId(project)] ??
                  primarySolutionId(project)
                }
                industryLabel={industryLabel(project)}
                watchLabel={t.projects.watchVideo}
                detailLabel={t.projects.detail}
                onOpen={() => setActive(project)}
                onVideo={() => setVideoProject(project)}
              />
            ))}
          </div>
        ) : null}

        {canCollapse ? (
          <div className="mt-8 flex justify-center border-t border-navy/10 pt-8">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex h-12 items-center justify-center border border-navy/25 bg-white px-7 font-mono text-[0.72rem] font-semibold tracking-[0.14em] text-navy uppercase transition hover:border-tb-accent hover:text-tb-accent-deep"
            >
              {expanded
                ? t.projects.collapse
                : `${t.projects.showAll} (${matching.length})`}
            </button>
          </div>
        ) : null}

        {visible.length === 0 ? (
          <p className="mt-10 text-sm text-charcoal/70">{t.projects.empty}</p>
        ) : null}
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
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
                  className={cn(
                    "img-industrial",
                    imageObjectClassName(resolveImageFit(active.imageFit)),
                  )}
                  style={{
                    objectPosition: resolveImagePosition(active.imagePosition),
                  }}
                />
              </div>
              <div className="space-y-4 p-5 md:p-7">
                <DialogHeader className="gap-2 text-left">
                  <p className="font-mono text-[0.7rem] tracking-[0.16em] text-tb-accent-deep uppercase">
                    {solutionTitleById[primarySolutionId(active)] ??
                      primarySolutionId(active)}
                    {industryLabel(active) ? ` · ${industryLabel(active)}` : ""}
                  </p>
                  <DialogTitle className="font-display text-2xl font-semibold text-navy">
                    {pickLocalizedName(active, lang)}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-charcoal/75">
                    {active.detail}
                  </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-charcoal">{active.outcome}</p>
                <ProjectSpecsTable
                  project={active}
                  lang={lang}
                  copy={{
                    specsTitle: t.projects.specsTitle,
                    referencePriceTitle: t.projects.referencePriceTitle,
                    referencePriceDisclaimer:
                      t.projects.referencePriceDisclaimer,
                  }}
                  compact
                />
                <ProjectReferencePrice
                  project={active}
                  lang={lang}
                  copy={{
                    specsTitle: t.projects.specsTitle,
                    referencePriceTitle: t.projects.referencePriceTitle,
                    referencePriceDisclaimer:
                      t.projects.referencePriceDisclaimer,
                  }}
                  compact
                />
                <div className="flex flex-wrap gap-3 pt-2">
                  {parseVideoUrl(active.videoUrl) ? (
                    <button
                      type="button"
                      className="inline-flex h-11 items-center border border-tb-accent bg-tb-accent/10 px-5 text-sm font-semibold text-navy"
                      onClick={() => {
                        setVideoProject(active);
                        setActive(null);
                      }}
                    >
                      {t.projects.watchVideo}
                    </button>
                  ) : null}
                  <a
                    href={sanitizeHref(
                      buildRfqHref({
                        service:
                          active.quoteSolutionId ||
                          active.quoteValue ||
                          primarySolutionId(active),
                        project: pickLocalizedName(active, lang),
                        note: active.outcome,
                      }),
                    )}
                    className="cta-primary inline-flex h-11 px-5"
                    onClick={() => setActive(null)}
                  >
                    {t.projects.quote}
                  </a>
                  <Link
                    href={`/du-an/${active.id}`}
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
                    {t.projects.close}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!videoProject && !!videoParsed}
        onOpenChange={(o) => !o && setVideoProject(null)}
      >
        <DialogContent
          className="max-h-[92vh] overflow-y-auto rounded-none border border-navy/20 bg-navy p-0 text-white sm:max-w-3xl"
          showCloseButton
        >
          {videoProject && videoParsed ? (
            <>
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                {videoParsed.kind === "file" ? (
                  // eslint-disable-next-line jsx-a11y/media-has-caption
                  <video
                    key={videoParsed.url}
                    className="h-full w-full object-contain"
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    poster={sanitizeSrc(videoProject.image)}
                    src={videoParsed.url}
                  />
                ) : (
                  <iframe
                    key={videoParsed.embedUrl}
                    title={videoProject.name}
                    src={`${videoParsed.embedUrl}${videoParsed.embedUrl.includes("?") ? "&" : "?"}autoplay=1`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )}
              </div>
              <div className="space-y-3 p-5 md:p-6">
                <DialogHeader className="gap-1 text-left">
                  <DialogTitle className="font-display text-xl font-semibold text-white">
                    {pickLocalizedName(videoProject, lang)}
                  </DialogTitle>
                  {videoProject.videoCaption ? (
                    <DialogDescription className="text-sm text-white/75">
                      {videoProject.videoCaption}
                    </DialogDescription>
                  ) : (
                    <DialogDescription className="sr-only">
                      {pickLocalizedName(videoProject, lang)}
                    </DialogDescription>
                  )}
                </DialogHeader>
                <a
                  href={sanitizeHref(
                    buildRfqHref({
                      service:
                        videoProject.quoteSolutionId ||
                        videoProject.quoteValue ||
                        primarySolutionId(videoProject),
                      project: pickLocalizedName(videoProject, lang),
                      note: videoProject.outcome,
                    }),
                  )}
                  className="cta-primary inline-flex h-11 px-5"
                  onClick={() => setVideoProject(null)}
                >
                  {t.projects.quote}
                </a>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ProjectCard({
  project,
  label,
  industryLabel,
  featured,
  compact,
  watchLabel,
  detailLabel,
  onOpen,
  onVideo,
}: {
  project: SiteProject;
  label: string;
  industryLabel?: string;
  featured?: boolean;
  compact?: boolean;
  watchLabel: string;
  detailLabel: string;
  onOpen: () => void;
  onVideo: () => void;
}) {
  const { lang } = useLanguage();
  const hasVideo = !!parseVideoUrl(project.videoUrl);
  const fit = resolveImageFit(project.imageFit);
  const name = pickLocalizedName(project, lang);

  if (compact) {
    return (
      <article className="relative flex overflow-hidden border border-navy/12 bg-white">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 gap-4 p-3 text-left"
        >
          <div
            className={cn(
              "relative h-24 w-32 shrink-0 overflow-hidden",
              imageFrameSurfaceClass(fit),
            )}
          >
            <Image
              loading="eager"
              src={sanitizeSrc(project.image)}
              alt={project.imageAlt}
              fill
              sizes="128px"
              className={cn("img-industrial", imageObjectClassName(fit))}
              style={{
                objectPosition: resolveImagePosition(project.imagePosition),
              }}
            />
          </div>
          <div className="min-w-0 py-1">
            <p className="font-mono text-[0.6rem] tracking-[0.14em] text-tb-accent-deep uppercase">
              {label}
            </p>
            <h3 className="mt-1 font-display text-base font-semibold text-navy">
              {name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs text-charcoal/70">
              {project.outcome}
            </p>
          </div>
        </button>
        {hasVideo ? (
          <button
            type="button"
            onClick={onVideo}
            className="absolute top-2 right-2 bg-tb-accent px-2 py-1 font-mono text-[0.6rem] font-semibold tracking-wide text-white uppercase"
          >
            {watchLabel}
          </button>
        ) : null}
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col overflow-hidden border border-navy/15 bg-mist2 transition hover:border-tb-accent-deep/50">
      <button type="button" onClick={onOpen} className="flex flex-1 flex-col text-left">
        <div
          className={cn(
            "relative overflow-hidden",
            featured && "frame-arch",
            featured ? "aspect-[16/10] md:aspect-[16/9]" : "aspect-[16/10]",
            imageFrameSurfaceClass(fit),
          )}
        >
          <Image
            loading="eager"
            src={sanitizeSrc(project.image)}
            alt={project.imageAlt}
            fill
            sizes={featured ? "(max-width: 1024px) 100vw, 60vw" : "33vw"}
            className={cn(
              "img-industrial",
              imageObjectClassName(fit),
              fit === "cover" &&
                "transition duration-700 group-hover:scale-[1.03]",
            )}
            style={{
              objectPosition: resolveImagePosition(project.imagePosition),
            }}
          />
          <span className="absolute top-3 left-3 bg-navy/80 px-2.5 py-1 font-mono text-[0.65rem] tracking-[0.14em] text-white uppercase">
            {label}
          </span>
        </div>
        <div className={cn("flex flex-1 flex-col gap-2 p-5", featured && "md:p-7")}>
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-steel-blue uppercase">
            {industryLabel || project.industry}
          </p>
          <h3
            className={cn(
              "font-display font-semibold text-navy text-balance",
              featured ? "text-2xl" : "text-lg",
            )}
          >
            {name}
          </h3>
          <p className="text-sm leading-relaxed text-charcoal/75">
            {project.outcome}
          </p>
          <span className="mt-auto pt-2 text-sm font-semibold text-steel-blue group-hover:text-tb-accent-deep">
            {detailLabel}
          </span>
        </div>
      </button>
      {hasVideo ? (
        <button
          type="button"
          onClick={onVideo}
          className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 border border-white/20 bg-tb-accent px-2.5 py-1.5 font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-white uppercase"
        >
          <span
            aria-hidden
            className="inline-block h-0 w-0 border-y-[4px] border-y-transparent border-l-[7px] border-l-white"
          />
          {watchLabel}
        </button>
      ) : null}
    </article>
  );
}
