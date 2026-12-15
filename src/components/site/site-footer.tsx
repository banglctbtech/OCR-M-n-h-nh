"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import type { SiteContact, SiteLegal } from "@/lib/content/types";
import { LanguageToggle, useLanguage } from "@/lib/i18n/language-provider";
import { isSafeHref } from "@/lib/safe-url";

function isValidExternalHttpUrl(raw?: string): boolean {
  if (!raw?.trim()) return false;
  const trimmed = raw.trim();
  return isSafeHref(trimmed) && /^https?:\/\//i.test(trimmed);
}

export function SiteFooterV2({
  contact,
  legal,
}: {
  contact: SiteContact;
  legal?: SiteLegal;
}) {
  const { lang, t } = useLanguage();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isEn = lang === "en";
  const year = new Date().getFullYear();

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  const companyName = legal?.companyName?.trim() || "";
  const taxCode = legal?.taxCode?.trim() || "";
  const businessLicense = legal?.businessLicense?.trim() || "";
  const licenseDate = legal?.licenseDate?.trim() || "";
  const licenseIssuer = legal?.licenseIssuer?.trim() || "";
  const representative = legal?.representative?.trim() || "";

  const bctUrl = legal?.bctRegistrationUrl?.trim() || "";
  const showBctBadge = Boolean(
    legal?.bctEnabled && bctUrl && isValidExternalHttpUrl(bctUrl),
  );
  const bctLabel =
    legal?.bctBadgeLabel?.trim() ||
    (isEn
      ? "Notified to Ministry of Industry & Trade"
      : "Đã thông báo Bộ Công Thương");

  const legalSegments: string[] = [];
  if (companyName) legalSegments.push(companyName);
  if (taxCode) {
    legalSegments.push(isEn ? `Tax ID: ${taxCode}` : `MST: ${taxCode}`);
  }
  if (businessLicense) {
    const licenseMeta = [
      licenseDate ? (isEn ? `issued ${licenseDate}` : `cấp ngày ${licenseDate}`) : "",
      licenseIssuer ? (isEn ? `by ${licenseIssuer}` : `tại ${licenseIssuer}`) : "",
    ]
      .filter(Boolean)
      .join(" ");
    legalSegments.push(
      `${isEn ? "Business Reg.:" : "GPKD:"} ${businessLicense}${licenseMeta ? ` (${licenseMeta})` : ""}`,
    );
  } else if (licenseDate || licenseIssuer) {
    const meta = [licenseDate, licenseIssuer].filter(Boolean).join(" · ");
    legalSegments.push(
      isEn ? `Business Registration: ${meta}` : `Cấp GPKD: ${meta}`,
    );
  }
  if (representative) {
    legalSegments.push(
      isEn
        ? `Legal Representative: ${representative}`
        : `Người đại diện PL: ${representative}`,
    );
  }

  return (
    <footer className="border-t border-white/10 bg-navy pb-28 text-white md:pb-12">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2 md:px-8 xl:grid-cols-[1.15fr_0.85fr_0.9fr_1.05fr]">
        <div>
          <BrandLogo variant="onDark" size="md" />
          <p className="mt-4 max-w-xs text-sm text-white/70">{t.footer.tagline}</p>
          <div className="mt-5">
            <p className="font-mono text-[0.65rem] tracking-[0.16em] text-white/50 uppercase">
              {t.footer.language}
            </p>
            <LanguageToggle className="mt-2 text-white" />
          </div>
        </div>

        <div>
          <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-bright uppercase">
            {isEn ? "Navigate" : "Điều hướng"}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li>
              <a href={sectionHref("#giai-phap")} className="hover:text-white">
                {t.nav.solutions}
              </a>
            </li>
            <li>
              <a href={sectionHref("#du-an")} className="hover:text-white">
                {t.nav.projects}
              </a>
            </li>
            <li>
              <a href={sectionHref("#nang-luc")} className="hover:text-white">
                {t.nav.capabilities}
              </a>
            </li>
            <li>
              <a href={sectionHref("#contact")} className="hover:text-white">
                {t.nav.contact}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-bright uppercase">
            {isEn ? "Policies & Legal" : "Chính sách & Pháp lý"}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li>
              <Link href="/chinh-sach-bao-mat" className="hover:text-white">
                {isEn ? "Privacy & NDA Policy" : "Chính sách bảo mật & NDA"}
              </Link>
            </li>
            <li>
              <Link href="/dieu-khoan-su-dung" className="hover:text-white">
                {isEn ? "Terms of Use" : "Điều khoản sử dụng"}
              </Link>
            </li>
            <li>
              <Link href="/chinh-sach-khieu-nai" className="hover:text-white">
                {isEn
                  ? "Inquiry & Complaint Handling"
                  : "Tiếp nhận & giải quyết khiếu nại"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-bright uppercase">
            {isEn ? "Contact" : "Liên hệ"}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li>
              <a href={`tel:${contact.phoneTel}`} className="hover:text-white">
                {contact.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${contact.email}`}
                className="break-all hover:text-white"
              >
                {contact.email}
              </a>
            </li>
            <li>{contact.address}</li>
            <li>
              {contact.zaloLabel}: {contact.zaloPhone}
            </li>
          </ul>

          {showBctBadge ? (
            <div className="mt-5">
              <a
                href={bctUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${bctLabel} (online.gov.vn)`}
                className="inline-flex items-center gap-3 border border-[#38BDF8]/45 bg-[#0C3B66] px-3.5 py-2.5 text-left transition hover:border-[#38BDF8] hover:bg-[#0F497E]"
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 28 28"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle
                    cx="14"
                    cy="14"
                    r="12.5"
                    stroke="#38BDF8"
                    strokeWidth="1.5"
                    fill="#0A2D4F"
                  />
                  <path
                    d="M8.5 14.3L12.1 17.8L19.5 10.4"
                    stroke="#34C774"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="flex flex-col leading-tight">
                  <span className="text-[0.7rem] font-bold tracking-[0.06em] text-white uppercase">
                    {bctLabel}
                  </span>
                  <span className="mt-0.5 font-mono text-[0.62rem] tracking-[0.08em] text-[#7DD3FC]">
                    online.gov.vn
                  </span>
                </span>
              </a>
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-white/55 md:px-8">
          {legalSegments.length > 0 ? (
            <p className="leading-relaxed text-white/70">
              {legalSegments.join(" · ")}
            </p>
          ) : null}
          <p>
            © {year} {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
