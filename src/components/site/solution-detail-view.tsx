"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Phone } from "lucide-react";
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
  pickLocalizedBullets,
  pickLocalizedCopy,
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
import { pillarForSolutionId } from "@/lib/solutions-pillars";
import { cn } from "@/lib/utils";

const PILLAR_LABELS = {
  machinery: {
    vi: "Máy tự động chuyên dụng",
    en: "Custom Automation Machinery",
  },
  robotics: {
    vi: "Robot công nghiệp",
    en: "Industrial Robotics",
  },
  conveyor: {
    vi: "Băng tải & xử lý vật liệu",
    en: "Conveyor & Material Handling",
  },
  integration: {
    vi: "Tích hợp hệ thống",
    en: "Automation System Integration",
  },
} as const;

export function SolutionDetailView({
  solution,
  capabilities,
  industries,
  relatedProjects,
  otherSolutions,
  contact,
}: {
  solution: SiteSolution;
  capabilities: SiteCapability[];
  industries: SiteIndustry[];
  relatedProjects: SiteProject[];
  otherSolutions: SiteSolution[];
  contact: SiteContact;
}) {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const pillarId = pillarForSolutionId(solution.id, solution.pillarId);
  const pillarLabel = PILLAR_LABELS[pillarId][lang];
  const title = pickLocalized(solution, lang);
  const altTitle = isEn ? solution.titleVi : solution.titleEn;
  const copy = pickLocalizedCopy(solution, lang);
  const bullets = pickLocalizedBullets(solution, lang);
  const fit = resolveImageFit(solution.imageFit);

  const rfqHref = sanitizeHref(
    buildRfqHref({
      service: solution.id,
      note: isEn
        ? `Solution inquiry: ${pickLocalized(solution, "en")}`
        : `Quan tâm giải pháp: ${pickLocalized(solution, "vi")}`,
    }),
  );

  return (
    <main className="pt-16 md:pt-[4.5rem] xl:pt-[4.75rem]">
      {/* Dark Industrial Hero Band */}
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
            <Link href="/#giai-phap" className="transition hover:text-white">
              {isEn ? "Solutions" : "Giải pháp"}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-tb-accent-bright">{title}</span>
          </nav>

          <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="min-w-0">
              <p className="font-mono text-[0.7rem] font-medium tracking-[0.2em] text-tb-accent-bright uppercase">
                {pillarLabel}
                {altTitle && altTitle !== title ? ` · ${altTitle}` : ""}
              </p>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.02em] text-balance text-white md:text-4xl xl:text-[2.85rem] xl:leading-[1.1]">
                {title}
              </h1>
              <div className="mt-5 h-px w-14 bg-tb-accent-bright" />
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80">
                {copy}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={rfqHref} className="cta-primary inline-flex">
                  {isEn
                    ? "Request technical consultation"
                    : "Yêu cầu tư vấn giải pháp này"}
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
                src={sanitizeSrc(solution.image)}
                alt={solution.imageAlt || title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                className={cn("img-industrial", imageObjectClassName(fit))}
                style={{
                  objectPosition: resolveImagePosition(solution.imagePosition),
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Technical Scope & Highlights */}
      <section className="border-b border-navy/10 bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div className="min-w-0">
              <p className="section-kicker">
                {isEn
                  ? "01 · Technical Scope & Specifications"
                  : "01 · Phạm vi kỹ thuật & hạng mục triển khai"}
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold text-navy md:text-3xl">
                {isEn
                  ? "Key engineering deliverables"
                  : "Hạng mục kỹ thuật trọng tâm"}
              </h2>
              <div className="industrial-rule" />

              {bullets.length > 0 ? (
                <ul className="mt-7 space-y-3.5">
                  {bullets.map((bullet, idx) => (
                    <li
                      key={`${bullet}-${idx}`}
                      className="flex items-start gap-3.5 border border-navy/12 bg-mist2 p-4"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-tb-accent-deep"
                        aria-hidden
                      />
                      <span className="text-sm leading-relaxed text-charcoal md:text-[0.95rem]">
                        {bullet}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="min-w-0 space-y-6">
              {industries.length > 0 ? (
                <div className="border border-navy/12 bg-mist2 p-6">
                  <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-tb-accent-deep uppercase">
                    {isEn ? "Applicable Industries" : "Ngành sản xuất ứng dụng"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {industries.map((industry) => (
                      <span
                        key={industry.id}
                        className="inline-flex items-center border border-navy/15 bg-white px-3 py-1.5 text-xs font-medium text-navy"
                      >
                        {pickLocalized(industry, lang)}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="border border-navy/12 bg-white p-6">
                <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-steel-blue uppercase">
                  {isEn ? "NDA & Site Survey" : "Khảo sát & bảo mật bản vẽ"}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/80">
                  {isEn
                    ? "TBTech engineers review drawings, cycle-time targets, and floor constraints directly with your plant team. NDA terms are available prior to sharing sensitive layouts."
                    : "Kỹ sư Thạch Bích làm việc trực tiếp trên bản vẽ, mục tiêu chu kỳ và ràng buộc mặt bằng nhà máy. Sẵn sàng ký NDA trước khi tiếp nhận tài liệu kỹ thuật."}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={rfqHref} className="cta-primary inline-flex h-11 px-5">
                    {isEn ? "Send RFQ" : "Gửi yêu cầu báo giá"}
                  </a>
                  <ZaloLink
                    contact={contact}
                    className="inline-flex h-11 items-center border border-navy/20 px-4 text-sm font-semibold text-navy transition hover:border-tb-accent"
                  >
                    {contact.zaloLabel}: {contact.zaloPhone}
                  </ZaloLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Chain */}
      {capabilities.length > 0 ? (
        <section className="border-b border-navy/10 bg-mist2 py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="section-kicker">
              {isEn
                ? "02 · Engineering Capabilities"
                : "02 · Năng lực kỹ thuật thực thi"}
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-navy md:text-3xl">
              {isEn
                ? "In-house execution chain for this solution"
                : "Chuỗi kỹ thuật in-house cho hạng mục này"}
            </h2>
            <div className="industrial-rule" />

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {capabilities.map((cap, idx) => (
                <div
                  key={cap.id}
                  className="border border-navy/12 bg-white p-5"
                >
                  <p className="font-mono text-xs text-tb-accent-deep">
                    {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 font-display text-base font-semibold text-navy">
                    {pickLocalized(cap, lang)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
                    {pickLocalizedBody(cap, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Related Projects */}
      {relatedProjects.length > 0 ? (
        <section className="border-b border-navy/10 bg-white py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="section-kicker">
                  {isEn ? "03 · Related Case Studies" : "03 · Dự án liên quan"}
                </p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-navy md:text-3xl">
                  {isEn
                    ? "Implemented projects in this solution line"
                    : "Dự án tiêu biểu thuộc dòng giải pháp này"}
                </h2>
                <div className="industrial-rule" />
              </div>
              <Link
                href="/#du-an"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-steel-blue hover:text-tb-accent-deep"
              >
                <span>{isEn ? "All projects" : "Xem tất cả dự án"}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProjects.map((project) => {
                const projFit = resolveImageFit(project.imageFit);
                const hasVideo = Boolean(parseVideoUrl(project.videoUrl));
                return (
                  <Link
                    key={project.id}
                    href={`/du-an/${project.id}`}
                    className="group flex flex-col overflow-hidden border border-navy/15 bg-mist2 transition hover:border-tb-accent-deep/60"
                  >
                    <div
                      className={cn(
                        "relative aspect-[16/10] w-full overflow-hidden",
                        imageFrameSurfaceClass(projFit),
                      )}
                    >
                      <Image
                        src={sanitizeSrc(project.image)}
                        alt={project.imageAlt || pickLocalizedName(project, lang)}
                        fill
                        loading="eager"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className={cn(
                          "img-industrial",
                          imageObjectClassName(projFit),
                          projFit === "cover" &&
                            "transition duration-500 group-hover:scale-[1.03]",
                        )}
                        style={{
                          objectPosition: resolveImagePosition(
                            project.imagePosition,
                          ),
                        }}
                      />
                      {hasVideo ? (
                        <span className="absolute top-3 right-3 bg-tb-accent px-2 py-1 font-mono text-[0.6rem] font-semibold tracking-wider text-white uppercase">
                          Video
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <h3 className="font-display text-lg font-semibold text-navy group-hover:text-tb-accent-deep">
                        {pickLocalizedName(project, lang)}
                      </h3>
                      <p className="line-clamp-3 text-sm leading-relaxed text-charcoal/75">
                        {project.outcome}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-steel-blue group-hover:text-tb-accent-deep">
                        <span>{isEn ? "View project" : "Xem chi tiết dự án"}</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Other Solutions Internal Cross-links */}
      {otherSolutions.length > 0 ? (
        <section className="border-b border-navy/10 bg-mist2 py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-navy">
                {isEn ? "Other TBTech Solutions" : "Các dòng giải pháp khác"}
              </h2>
              <Link
                href="/#giai-phap"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-steel-blue hover:text-tb-accent-deep"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                <span>{isEn ? "Back to overview" : "Về tổng quan giải pháp"}</span>
              </Link>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {otherSolutions.map((other) => (
                <Link
                  key={other.id}
                  href={`/giai-phap/${other.id}`}
                  className="flex min-h-12 items-center justify-between gap-2 border border-navy/12 bg-white px-4 py-3 text-sm font-medium text-navy transition hover:border-tb-accent/60 hover:text-tb-accent-deep"
                >
                  <span className="line-clamp-2">{pickLocalized(other, lang)}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Contextual RFQ CTA Band */}
      <section className="bg-[#10243A] py-14 text-white md:py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center md:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[0.68rem] tracking-[0.2em] text-tb-accent-bright uppercase">
              {isEn ? "Next Step · Technical RFQ" : "Bước tiếp theo · Tư vấn kỹ thuật"}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white md:text-3xl">
              {isEn
                ? `Discuss ${title} for your plant`
                : `Trao đổi bài toán ${title} cho nhà máy của bạn`}
            </h2>
            <p className="mt-2 text-sm text-white/75">
              {isEn
                ? "Pre-filled solution context — our engineers follow up directly via email or phone."
                : "Form báo giá sẽ tự điền sẵn hạng mục giải pháp này để đội ngũ kỹ thuật phản hồi đúng phạm vi."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={rfqHref} className="cta-primary inline-flex">
              {isEn ? "Go to RFQ Form" : "Đến form tư vấn kỹ thuật"}
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="cta-secondary inline-flex"
            >
              {contact.email}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
