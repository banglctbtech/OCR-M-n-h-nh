"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { SiteContact, SiteLegal } from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";

export type LegalSection = {
  titleVi: string;
  titleEn: string;
  paragraphsVi: string[];
  paragraphsEn: string[];
  bulletsVi?: string[];
  bulletsEn?: string[];
};

const POLICY_NAV = [
  {
    href: "/chinh-sach-bao-mat",
    labelVi: "Chính sách bảo mật & NDA",
    labelEn: "Privacy & NDA Policy",
  },
  {
    href: "/dieu-khoan-su-dung",
    labelVi: "Điều khoản sử dụng",
    labelEn: "Terms of Use",
  },
  {
    href: "/chinh-sach-khieu-nai",
    labelVi: "Tiếp nhận & giải quyết khiếu nại",
    labelEn: "Technical Inquiry & Complaint Handling",
  },
] as const;

export function LegalPageContent({
  currentPath,
  kickerVi,
  kickerEn,
  titleVi,
  titleEn,
  leadVi,
  leadEn,
  sections,
  contact,
  legal,
}: {
  currentPath: string;
  kickerVi: string;
  kickerEn: string;
  titleVi: string;
  titleEn: string;
  leadVi: string;
  leadEn: string;
  sections: LegalSection[];
  contact: SiteContact;
  legal?: SiteLegal;
}) {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  const companyName =
    legal?.companyName?.trim() || "Công ty TNHH Thạch Bích (TBTech)";
  const taxCode = legal?.taxCode?.trim() || "";
  const businessLicense = legal?.businessLicense?.trim() || "";
  const licenseDate = legal?.licenseDate?.trim() || "";
  const licenseIssuer = legal?.licenseIssuer?.trim() || "";
  const representative = legal?.representative?.trim() || "";

  return (
    <main className="pt-16 md:pt-[4.5rem] xl:pt-[4.75rem]">
      {/* Header Band */}
      <section className="border-b border-white/10 bg-[#10243A] py-12 text-white md:py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 font-mono text-[0.7rem] tracking-[0.12em] text-white/65 uppercase"
          >
            <Link href="/" className="transition hover:text-white">
              {isEn ? "Home" : "Trang chủ"}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-tb-accent-bright">
              {isEn ? titleEn : titleVi}
            </span>
          </nav>

          <p className="mt-6 font-mono text-[0.68rem] font-medium tracking-[0.2em] text-tb-accent-bright uppercase">
            {isEn ? kickerEn : kickerVi}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold tracking-[-0.02em] text-balance text-white md:text-4xl">
            {isEn ? titleEn : titleVi}
          </h1>
          <div className="mt-5 h-px w-14 bg-tb-accent-bright" />
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">
            {isEn ? leadEn : leadVi}
          </p>
        </div>
      </section>

      {/* Body + Sidebar */}
      <section className="bg-white py-12 md:py-16 xl:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 md:px-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
          <div className="min-w-0 space-y-10">
            {sections.map((section, idx) => {
              const title = isEn ? section.titleEn : section.titleVi;
              const paragraphs = isEn
                ? section.paragraphsEn
                : section.paragraphsVi;
              const bullets = isEn ? section.bulletsEn : section.bulletsVi;

              return (
                <article
                  key={section.titleVi}
                  className="border-b border-navy/10 pb-8 last:border-b-0 last:pb-0"
                >
                  <p className="font-mono text-xs font-medium tracking-[0.16em] text-tb-accent-deep uppercase">
                    {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h2 className="mt-2 font-display text-xl font-semibold text-navy md:text-2xl">
                    {title}
                  </h2>
                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal/85 md:text-[0.95rem]">
                    {paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                  </div>
                  {bullets && bullets.length > 0 ? (
                    <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-charcoal/85 md:text-[0.95rem]">
                      {bullets.map((b, bIdx) => (
                        <li key={bIdx} className="flex gap-3">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-tb-accent" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              );
            })}

            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-steel-blue hover:text-tb-accent-deep"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                <span>{isEn ? "Back to homepage" : "Quay về trang chủ"}</span>
              </Link>
            </div>
          </div>

          <aside className="min-w-0 space-y-6">
            <div className="border border-navy/12 bg-mist2 p-5">
              <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-tb-accent-deep uppercase">
                {isEn ? "Responsible Entity" : "Đơn vị chịu trách nhiệm"}
              </p>
              <p className="mt-3 font-display text-base font-semibold text-navy">
                {companyName}
              </p>
              <dl className="mt-3 space-y-2 text-sm text-charcoal/80">
                <div>
                  <dt className="text-xs text-charcoal/55">
                    {isEn ? "Address" : "Địa chỉ"}
                  </dt>
                  <dd className="mt-0.5">{contact.address}</dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Hotline</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`tel:${contact.phoneTel}`}
                      className="font-medium text-navy hover:text-tb-accent-deep"
                    >
                      {contact.phoneDisplay}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Email</dt>
                  <dd className="mt-0.5 break-all">
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-medium text-navy hover:text-tb-accent-deep"
                    >
                      {contact.email}
                    </a>
                  </dd>
                </div>
                {taxCode ? (
                  <div>
                    <dt className="text-xs text-charcoal/55">
                      {isEn ? "Tax ID" : "Mã số thuế"}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs text-navy">
                      {taxCode}
                    </dd>
                  </div>
                ) : null}
                {businessLicense ? (
                  <div>
                    <dt className="text-xs text-charcoal/55">
                      {isEn ? "Business Registration" : "Số GPKD"}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs text-navy">
                      {businessLicense}
                    </dd>
                  </div>
                ) : null}
                {licenseDate || licenseIssuer ? (
                  <div>
                    <dt className="text-xs text-charcoal/55">
                      {isEn ? "Issuance" : "Cấp phép"}
                    </dt>
                    <dd className="mt-0.5 text-xs text-navy">
                      {[licenseDate, licenseIssuer].filter(Boolean).join(" · ")}
                    </dd>
                  </div>
                ) : null}
                {representative ? (
                  <div>
                    <dt className="text-xs text-charcoal/55">
                      {isEn ? "Legal Representative" : "Người đại diện PL"}
                    </dt>
                    <dd className="mt-0.5 text-navy">{representative}</dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="border border-navy/12 bg-white p-5">
              <p className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-steel-blue uppercase">
                {isEn ? "Policy Documents" : "Danh mục chính sách"}
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {POLICY_NAV.map((item) => {
                  const active = item.href === currentPath;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={
                          active
                            ? "block border-l-2 border-tb-accent bg-mist2 px-3 py-2 font-semibold text-navy"
                            : "block border-l-2 border-transparent px-3 py-2 text-charcoal/75 transition hover:border-navy/30 hover:text-navy"
                        }
                      >
                        {isEn ? item.labelEn : item.labelVi}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
