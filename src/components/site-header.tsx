import { BrandLogo } from "@/components/brand-logo";
import { ZaloLink } from "@/components/zalo-link";
import type { SiteContact } from "@/lib/content/types";

export function SiteHeader({ contact }: { contact: SiteContact }) {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="border-b border-white/10 bg-steel-deep/40 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 md:px-8 md:py-3.5">
          <a
            href="#top"
            aria-label="TBTech — Thạch Bích trang chủ"
            className="min-w-0 shrink"
          >
            <BrandLogo variant="onDark" size="md" className="max-md:[&_img]:h-8" />
          </a>
          <nav className="hidden items-center gap-7 text-sm text-white/82 md:flex">
            <a href="#giai-phap" className="transition hover:text-white">
              Giải pháp
            </a>
            <a href="#du-an" className="transition hover:text-white">
              Dự án
            </a>
            <a href="#nang-luc" className="transition hover:text-white">
              Năng lực
            </a>
            <ZaloLink contact={contact} className="transition hover:text-[#7dcea0]">
              {contact.zaloLabel}
            </ZaloLink>
            <a
              href="#bao-gia"
              className="border border-brand/80 bg-brand px-3.5 py-1.5 font-semibold tracking-wide text-white transition hover:bg-brand-deep"
            >
              Yêu cầu báo giá
            </a>
          </nav>
          <div className="flex items-center gap-2 md:hidden">
            <ZaloLink
              contact={contact}
              className="border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm"
            >
              Zalo Javis
            </ZaloLink>
            <a
              href="#bao-gia"
              className="border border-brand/70 bg-brand px-3 py-1.5 text-xs font-semibold text-white"
            >
              Báo giá
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
