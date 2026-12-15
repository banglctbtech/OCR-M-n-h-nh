"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Film, Phone } from "lucide-react";
import {
  ProjectReferencePrice,
  ProjectSpecsTable,
} from "@/components/site/project-specs";
import { ZaloLink } from "@/components/zalo-link";
import {
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import {
  pickLocalized,
  pickLocalizedBody,
  pickLocalizedName,
} from "@/lib/content/localize";
import type {
  SiteCapability,
  SiteContact,
  SiteIndustry,
  SiteProject,
  SiteSolution,
} from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { parseVideoUrl } from "@/lib/media/video";
import { buildRfqHref } from "@/lib/rfq-deeplink";
import { sanitizeHref, sanitizeSrc } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

export function ProjectDetailView({
  project,
  linkedSolutions,
  linkedIndustries,
  linkedCapabilities,
  relatedProjects,
  contact,
}: {
  project: SiteProject;
  linkedSolutions: SiteSolution[];
  linkedIndustries: SiteIndustry[];
  linkedCapabilities: SiteCapability[];
  relatedProjects: SiteProject[];
  contact: SiteContact;
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === "en";
  const specsCopy = {
    specsTitle: t.projects.specsTitle,
    referencePriceTitle: t.projects.referencePriceTitle,
    referencePriceDisclaimer: t.projects.referencePriceDisclaimer,
  };

  const name = pickLocalizedName(project, lang);
  const fit = resolveImageFit(project.imageFit);
  const parsedVideo = parseVideoUrl(project.videoUrl);

  const primarySolutionId =
    project.quoteSolutionId ||
    linkedSolutions[0]?.id ||
    project.solutionIds?.[0] ||
    project.quoteValue ||
    project.category ||
    "";

  const rfqHref = sanitizeHref(
    buildRfqHref({
      service: primarySolutionId,
      project: project.id,
      note: project.outcome,
    }),
  );

  return (
    <main className="pt-16 md:pt-[4.5rem] xl:pt-[4.75rem]">
      {/* Dark Industrial Header Band */}
      <section className="border-b border-white/10 bg-[#10243A] py-12 text-white md:py-16 xl:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 font-mono text-[0.7rem] tracking-[0.12em] text-white/65 uppercase"
          >
            <Link href="/" className="transition hover:text-white">
              {isEn ? "Home" : "Trang chủ"}
            </Link>
            <span aria-hidden>/</span>
            <Link href="/#du-an" className="transition hover:text-white">
              {isEn ? "Projects" : "Dự án"}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-tb-accent-bright">{name}</span>
          </nav>

          <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="min-w-0">
              {linkedSolutions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {linkedSolutions.map((sol) => (
                    <Link
                      key={sol.id}
                      href={`/giai-phap/${sol.id}`}
                      className="inline-flex items-center border border-tb-accent-bright/40 bg-white/5 px-2.5 py-1 font-mono text-[0.65rem] tracking-[0.14em] text-tb-accent-bright uppercase transition hover:border-tb-accent-bright hover:bg-white/10"
                    >
                      {pickLocalized(sol, lang)}
                    </Link>
                  ))}
                </div>
              ) : null}

              <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.02em] text-balance text-white md:text-4xl xl:text-[2.75rem] xl:leading-[1.1]">
                {name}
              </h1>
              <div className="mt-5 h-px w-14 bg-tb-accent-bright" />
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80">
                {project.outcome}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={rfqHref} className="cta-primary inline-flex">
                  {isEn
                    ? "Consult on a similar scope"
                    : "Tư vấn giải pháp tương tự"}
                </a>
                <a
                  href={`tel:${contact.phoneTel}`}
                  className="cta-secondary inline-flex gap-2"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  <span>{contact.phoneDisplay}</span>
                </a>
              </div>
            </div>

            <div
              className={cn(
                "frame-arch relative aspect-[16/10] w-full overflow-hidden border border-white/15",
                imageFrameSurfaceClass(fit),
              )}
            >
              <Image
                src={sanitizeSrc(project.image)}
                alt={project.imageAlt || name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                className={cn("img-industrial", imageObjectClassName(fit))}
                style={{
                  objectPosition: resolveImagePosition(project.imagePosition),
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Optional Video Showcase */}
      {parsedVideo ? (
        <section className="border-b border-navy/10 bg-[#0b1929] py-12 text-white md:py-16">
          <div className="mx-auto max-w-5xl px-5 md:px-8">
            <div className="flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.18em] text-tb-accent-bright uppercase">
              <Film className="h-4 w-4" aria-hidden />
              <span>{isEn ? "Project Video" : "Video vận hành thực tế"}</span>
            </div>
            <div className="mt-4 aspect-video w-full overflow-hidden border border-white/15 bg-black">
              {parsedVideo.kind === "file" ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <video
                  className="h-full w-full object-contain"
                  controls
                  playsInline
                  preload="metadata"
                  poster={sanitizeSrc(project.image)}
                  src={parsedVideo.url}
                />
              ) : (
                <iframe
                  title={name}
                  src={parsedVideo.embedUrl}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )}
            </div>
            {project.videoCaption ? (
              <p className="mt-3 text-sm text-white/75">
                {project.videoCaption}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Technical Detail & Relational Metadata */}
      <section className="border-b border-navy/10 bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div className="min-w-0 space-y-6">
              <div>
                <p className="section-kicker">
                  {isEn ? "01 · Project Scope" : "01 · Mô tả kỹ thuật dự án"}
                </p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-navy md:text-3xl">
                  {isEn
                    ? "Engineering overview & outcome"
                    : "Tổng quan triển khai & kết quả"}
                </h2>
                <div className="industrial-rule" />
              </div>

              {project.detail ? (
                <p className="text-base leading-relaxed text-charcoal/85">
                  {project.detail}
                </p>
              ) : null}

              <ProjectSpecsTable
                project={project}
                lang={lang}
                copy={specsCopy}
              />

              <ProjectReferencePrice
                project={project}
                lang={lang}
                copy={specsCopy}
              />

              <div className="border-l-2 border-tb-accent bg-mist2 p-5">
                <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-deep uppercase">
                  {isEn ? "Line Outcome" : "Giá trị mang lại cho dây chuyền"}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-navy">
                  {project.outcome}
                </p>
              </div>

              {linkedCapabilities.length > 0 ? (
                <div className="pt-2">
                  <h3 className="font-mono text-[0.7rem] font-medium tracking-[0.18em] text-steel-blue uppercase">
                    {isEn
                      ? "Engineering Capabilities Applied"
                      : "Năng lực kỹ thuật liên quan"}
                  </h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {linkedCapabilities.map((cap) => (
                      <div
                        key={cap.id}
                        className="border border-navy/12 bg-mist2 p-4"
                      >
                        <p className="font-display text-sm font-semibold text-navy">
                          {pickLocalized(cap, lang)}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-charcoal/75">
                          {pickLocalizedBody(cap, lang)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="min-w-0 space-y-5">
              {/* Linked Solutions */}
              {linkedSolutions.length > 0 ? (
                <div className="border border-navy/12 bg-mist2 p-6">
                  <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-tb-accent-deep uppercase">
                    {isEn ? "Linked Solutions" : "Giải pháp áp dụng"}
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {linkedSolutions.map((sol) => (
                      <li key={sol.id}>
                        <Link
                          href={`/giai-phap/${sol.id}`}
                          className="flex min-h-11 items-center justify-between gap-2 border border-navy/12 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition hover:border-tb-accent hover:text-tb-accent-deep"
                        >
                          <span>{pickLocalized(sol, lang)}</span>
                          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Linked Industries */}
              {linkedIndustries.length > 0 || project.industry ? (
                <div className="border border-navy/12 bg-mist2 p-6">
                  <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-steel-blue uppercase">
                    {isEn ? "Industries" : "Ngành ứng dụng"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {linkedIndustries.length > 0 ? (
                      linkedIndustries.map((ind) => (
                        <span
                          key={ind.id}
                          className="inline-flex items-center border border-navy/15 bg-white px-3 py-1.5 text-xs font-medium text-navy"
                        >
                          {pickLocalized(ind, lang)}
                        </span>
                      ))
                    ) : (
                      <span className="inline-flex items-center border border-navy/15 bg-white px-3 py-1.5 text-xs font-medium text-navy">
                        {project.industry}
                      </span>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Direct Consultation Box */}
              <div className="border border-navy/12 bg-white p-6">
                <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-tb-accent-deep uppercase">
                  {isEn ? "Need a Similar System?" : "Cần triển khai bài toán tương tự?"}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-charcoal/75">
                  {isEn
                    ? "Send your line targets or drawings — our engineers will scope feasibility, mechanical/PLC integration, and quotation."
                    : "Gửi yêu cầu kèm ngữ cảnh dự án này — kỹ sư Thạch Bích sẽ trao đổi khả thi cơ · điện · PLC và đề xuất phương án phù hợp."}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={rfqHref} className="cta-primary inline-flex h-11 px-5">
                    {isEn ? "Request RFQ" : "Gửi yêu cầu tư vấn"}
                  </a>
                  <ZaloLink
                    contact={contact}
                    className="inline-flex h-11 items-center border border-navy/20 px-4 text-sm font-semibold text-navy transition hover:border-tb-accent"
                  >
                    {contact.zaloLabel}
                  </ZaloLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Projects */}
      {relatedProjects.length > 0 ? (
        <section className="border-b border-navy/10 bg-mist2 py-14 md:py-16">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-navy">
                {isEn ? "Related Projects" : "Các dự án tiêu biểu khác"}
              </h2>
              <Link
                href="/#du-an"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-steel-blue hover:text-tb-accent-deep"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                <span>{isEn ? "All projects" : "Xem toàn bộ dự án"}</span>
              </Link>
            </div>

            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProjects.map((other) => {
                const otherFit = resolveImageFit(other.imageFit);
                return (
                  <Link
                    key={other.id}
                    href={`/du-an/${other.id}`}
                    className="group flex flex-col overflow-hidden border border-navy/12 bg-white transition hover:border-tb-accent-deep/60"
                  >
                    <div
                      className={cn(
                        "relative aspect-[16/10] w-full overflow-hidden",
                        imageFrameSurfaceClass(otherFit),
                      )}
                    >
                      <Image
                        src={sanitizeSrc(other.image)}
                        alt={other.imageAlt || pickLocalizedName(other, lang)}
                        fill
                        loading="eager"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className={cn(
                          "img-industrial",
                          imageObjectClassName(otherFit),
                        )}
                        style={{
                          objectPosition: resolveImagePosition(
                            other.imagePosition,
                          ),
                        }}
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <h3 className="font-display text-base font-semibold text-navy group-hover:text-tb-accent-deep">
                        {pickLocalizedName(other, lang)}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-charcoal/75">
                        {other.outcome}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
