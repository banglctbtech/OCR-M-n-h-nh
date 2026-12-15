"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { SiteProject, SiteProjectFilter } from "@/lib/content/types";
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
import { parseVideoUrl } from "@/lib/media/video";
import { useReveal } from "@/hooks/use-reveal";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function Projects({
  projects,
  filters,
}: {
  projects: SiteProject[];
  filters: SiteProjectFilter[];
}) {
  const headingRef = useReveal<HTMLDivElement>();
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState<SiteProject | null>(null);
  const [videoProject, setVideoProject] = useState<SiteProject | null>(null);

  const labelById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of filters) {
      if (f.id !== "all") map[f.id] = f.label;
    }
    return map;
  }, [filters]);

  const visible = useMemo(() => {
    if (filter === "all") return projects;
    return projects.filter((project) => project.category === filter);
  }, [filter, projects]);

  const videoParsed = videoProject
    ? parseVideoUrl(videoProject.videoUrl)
    : null;

  return (
    <section
      id="du-an"
      className="relative border-y border-border bg-[#eef2f4]/70 py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div ref={headingRef} className="reveal max-w-2xl">
          <p className="section-kicker">Dự án tiêu biểu</p>
          <h2 className="section-title">Case theo đúng các dòng giải pháp</h2>
          <div className="industrial-rule" />
          <p className="mt-5 text-muted-foreground md:text-[1.02rem]">
            Lọc theo hạng mục giải pháp — từ gia công CNC, máy quấn màng, băng
            tải đến AGV/AMR và các cell ngành.
          </p>
        </div>

        <div
          className="mt-9 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Lọc theo dòng giải pháp"
        >
          {filters.map((item) => {
            const selected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "border px-3.5 py-2 text-sm font-medium tracking-wide transition",
                  selected
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-card text-steel hover:border-brand/40 hover:text-brand-deep",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible.map((project) => {
            const hasVideo = !!parseVideoUrl(project.videoUrl);
            return (
              <article
                key={project.id}
                className="group relative flex flex-col overflow-hidden border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_20px_44px_-28px_rgba(12,22,29,0.45)]"
              >
                <button
                  type="button"
                  onClick={() => setActive(project)}
                  className="flex flex-1 flex-col text-left"
                >
                  <div
                    className={cn(
                      "relative aspect-[16/10] overflow-hidden",
                      imageFrameSurfaceClass(resolveImageFit(project.imageFit)),
                    )}
                  >
                    <Image
                      src={sanitizeSrc(project.image)}
                      alt={project.imageAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className={cn(
                        imageObjectClassName(resolveImageFit(project.imageFit)),
                        resolveImageFit(project.imageFit) === "cover" &&
                          "transition duration-700 group-hover:scale-[1.04]",
                      )}
                      style={{
                        objectPosition: resolveImagePosition(
                          project.imagePosition,
                        ),
                      }}
                    />
                    <span className="absolute top-3 left-3 bg-steel-deep/80 px-2.5 py-1 font-mono text-[0.65rem] tracking-[0.14em] text-white uppercase backdrop-blur-sm">
                      {labelById[project.category] ?? project.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-5 md:p-6">
                    <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-brand-deep uppercase">
                      {project.industry}
                    </p>
                    <h3 className="font-display text-lg font-semibold tracking-wide text-steel text-balance md:text-[1.12rem]">
                      {project.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {project.outcome}
                    </p>
                    <span className="mt-auto pt-2 text-sm font-semibold text-brand-deep transition group-hover:underline">
                      Xem chi tiết
                    </span>
                  </div>
                </button>
                {hasVideo ? (
                  <button
                    type="button"
                    onClick={() => setVideoProject(project)}
                    className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 border border-white/25 bg-brand px-2.5 py-1.5 font-mono text-[0.65rem] font-semibold tracking-[0.12em] text-white uppercase shadow-[0_8px_20px_-10px_rgba(12,22,29,0.8)] transition hover:bg-brand-deep"
                  >
                    <span aria-hidden className="inline-block h-0 w-0 border-y-[4px] border-y-transparent border-l-[7px] border-l-white" />
                    Xem video
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 text-sm text-muted-foreground" role="status">
            Chưa có dự án trong nhóm này.
          </p>
        ) : null}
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
                  <p className="font-mono text-[0.7rem] tracking-[0.16em] text-brand-deep uppercase">
                    {labelById[active.category] ?? active.category} ·{" "}
                    {active.industry}
                  </p>
                  <DialogTitle className="font-display text-2xl font-semibold tracking-wide text-steel">
                    {active.name}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-muted-foreground md:text-[0.95rem]">
                    {active.detail}
                  </DialogDescription>
                </DialogHeader>
                <p className="text-sm leading-relaxed text-steel">
                  {active.outcome}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  {parseVideoUrl(active.videoUrl) ? (
                    <button
                      type="button"
                      className="inline-flex h-11 items-center justify-center border border-brand bg-brand/10 px-5 text-sm font-semibold text-brand-deep transition hover:bg-brand hover:text-white"
                      onClick={() => {
                        setVideoProject(active);
                        setActive(null);
                      }}
                    >
                      Xem video
                    </button>
                  ) : null}
                  <a
                    href={sanitizeHref(
                      `/?service=${encodeURIComponent(active.quoteValue)}#bao-gia`,
                    )}
                    className="inline-flex h-11 items-center justify-center bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-deep"
                    onClick={() => setActive(null)}
                  >
                    Yêu cầu báo giá giải pháp tương tự
                  </a>
                  <button
                    type="button"
                    className="inline-flex h-11 items-center justify-center border border-border px-5 text-sm font-medium text-steel transition hover:border-steel/40"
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

      <Dialog
        open={!!videoProject && !!videoParsed}
        onOpenChange={(open) => {
          if (!open) setVideoProject(null);
        }}
      >
        <DialogContent
          className="max-h-[92vh] overflow-y-auto rounded-none border border-border bg-[#0C161D] p-0 text-white sm:max-w-3xl"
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
              <div className="space-y-2 p-5 md:p-6">
                <DialogHeader className="gap-1 text-left">
                  <DialogTitle className="font-display text-xl font-semibold tracking-wide text-white">
                    {videoProject.name}
                  </DialogTitle>
                  {videoProject.videoCaption ? (
                    <DialogDescription className="text-sm text-white/75">
                      {videoProject.videoCaption}
                    </DialogDescription>
                  ) : (
                    <DialogDescription className="sr-only">
                      Video dự án {videoProject.name}
                    </DialogDescription>
                  )}
                </DialogHeader>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
