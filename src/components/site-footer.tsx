import { BrandLogo } from "@/components/brand-logo";
import { ZaloLink } from "@/components/zalo-link";
import type { SiteContact } from "@/lib/content/types";

export function SiteFooter({ contact }: { contact: SiteContact }) {
  return (
    <footer className="border-t border-white/10 bg-steel-deep text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-8">
        <div>
          <BrandLogo variant="onDark" size="lg" />
          <p className="mt-5 text-sm tracking-wide text-white/55">
            Công ty TNHH Thạch Bích
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
            {contact.address}
          </p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
            <a
              href={`tel:${contact.phoneTel}`}
              className="font-mono tracking-wide transition hover:text-[#7dcea0]"
            >
              {contact.phoneDisplay}
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="transition hover:text-[#7dcea0]"
            >
              {contact.email}
            </a>
            <ZaloLink
              contact={contact}
              className="font-mono tracking-wide transition hover:text-[#7dcea0]"
            >
              {contact.zaloLabel}: {contact.zaloPhone}
            </ZaloLink>
          </div>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-white/40">
          Bản xem thử marketing — không phải website chính thức tại
          tbtech.com.vn.
        </p>
      </div>
    </footer>
  );
}
