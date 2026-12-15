"use client";

import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminContent } from "@/hooks/use-admin-content";
import type { SiteLegal } from "@/lib/content/types";

const EMPTY_LEGAL: SiteLegal = {
  companyName: "",
  taxCode: "",
  businessLicense: "",
  licenseIssuer: "",
  licenseDate: "",
  representative: "",
  bctEnabled: false,
  bctRegistrationUrl: "",
  bctBadgeLabel: "",
};

export default function AdminContactsPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const contact = content.contact;
  const legal: SiteLegal = { ...EMPTY_LEGAL, ...content.legal };

  function patchContact<K extends keyof typeof contact>(
    key: K,
    value: (typeof contact)[K],
  ) {
    setContent({
      ...content!,
      contact: { ...content!.contact, [key]: value },
    });
  }

  function patchLegal<K extends keyof SiteLegal>(key: K, value: SiteLegal[K]) {
    setContent({
      ...content!,
      legal: { ...EMPTY_LEGAL, ...content!.legal, [key]: value },
    });
  }

  const bctUrlValid = /^https?:\/\/.+/i.test(
    legal.bctRegistrationUrl?.trim() ?? "",
  );
  const badgeActive = Boolean(legal.bctEnabled && bctUrlValid);

  return (
    <AdminShell>
      <h1 className="font-display text-2xl font-semibold">
        Liên hệ, báo giá & pháp lý
      </h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 border border-border bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Liên hệ</h2>
          {(
            [
              ["phoneDisplay", "Số điện thoại hiển thị"],
              ["phoneTel", "tel: link"],
              ["email", "Email"],
              ["address", "Địa chỉ"],
              ["zaloLabel", "Nhãn Zalo"],
              ["zaloPhone", "Zalo phone"],
              ["zaloUrl", "Zalo https"],
              ["zaloAppUrl", "Zalo deep-link"],
              ["zaloAppUrlIntl", "Zalo deep-link intl"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <label className="text-sm font-medium">{label}</label>
              <input
                className="h-10 w-full border border-input px-2.5 text-sm"
                value={contact[key]}
                onChange={(e) => patchContact(key, e.target.value)}
              />
            </div>
          ))}
        </div>

        <div className="space-y-4 border border-border bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Form báo giá</h2>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Đoạn giới thiệu</label>
            <textarea
              className="min-h-28 w-full border border-input px-2.5 py-2 text-sm"
              value={content.quoteIntro}
              onChange={(e) =>
                setContent({ ...content, quoteIntro: e.target.value })
              }
            />
          </div>
          <div className="rounded-none border border-dashed border-border bg-[#F8FAFB] p-4 text-sm leading-relaxed text-muted-foreground">
            <p className="font-medium text-steel">
              Dropdown RFQ đồng bộ tự động
            </p>
            <p className="mt-2">
              <strong>Giải pháp cần tư vấn</strong> lấy từ{" "}
              <code className="font-mono text-xs">/admin/solutions</code>.{" "}
              <strong>Ngành sản xuất</strong> lấy từ{" "}
              <code className="font-mono text-xs">/admin/industries</code>. Không
              cần (và không còn) nhập tay danh sách value|label tại đây.
            </p>
            <p className="mt-2 font-mono text-xs">
              Hiện có {content.quoteOptions?.length ?? 0} option giải pháp ·{" "}
              {content.industries?.length ?? 0} ngành.
            </p>
          </div>
        </div>
      </div>

      {/* Legal & Bộ Công Thương (online.gov.vn) */}
      <section className="mt-6 border border-border bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-steel">
              Pháp lý &amp; Bộ Công Thương (online.gov.vn)
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Các trường để trống sẽ tự động ẩn ngoài footer — không hiển thị dữ
              liệu giả.
            </p>
          </div>
          <span
            className={
              badgeActive
                ? "inline-flex items-center border border-brand/30 bg-brand-soft px-3 py-1 font-mono text-xs font-medium text-brand-deep"
                : "inline-flex items-center border border-border bg-muted px-3 py-1 font-mono text-xs text-muted-foreground"
            }
          >
            {badgeActive
              ? "Huy hiệu BCT: Đang hiển thị"
              : "Huy hiệu BCT: Đang ẩn"}
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-sm font-medium" htmlFor="legal-companyName">
              Tên doanh nghiệp đầy đủ theo GPKD
            </label>
            <input
              id="legal-companyName"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="Ví dụ: Công ty TNHH Thạch Bích"
              value={legal.companyName ?? ""}
              onChange={(e) => patchLegal("companyName", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="legal-taxCode">
              Mã số thuế (MST)
            </label>
            <input
              id="legal-taxCode"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="Nhập MST khi sẵn sàng công khai"
              value={legal.taxCode ?? ""}
              onChange={(e) => patchLegal("taxCode", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="text-sm font-medium"
              htmlFor="legal-businessLicense"
            >
              Số Giấy chứng nhận ĐKDN / GPKD
            </label>
            <input
              id="legal-businessLicense"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="Số GPKD (nếu khác MST)"
              value={legal.businessLicense ?? ""}
              onChange={(e) => patchLegal("businessLicense", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="legal-licenseDate">
              Ngày cấp GPKD
            </label>
            <input
              id="legal-licenseDate"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="dd/mm/yyyy"
              value={legal.licenseDate ?? ""}
              onChange={(e) => patchLegal("licenseDate", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="text-sm font-medium"
              htmlFor="legal-licenseIssuer"
            >
              Nơi cấp GPKD
            </label>
            <input
              id="legal-licenseIssuer"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="Ví dụ: Sở Kế hoạch và Đầu tư TP. Hà Nội"
              value={legal.licenseIssuer ?? ""}
              onChange={(e) => patchLegal("licenseIssuer", e.target.value)}
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label
              className="text-sm font-medium"
              htmlFor="legal-representative"
            >
              Người đại diện theo pháp luật
            </label>
            <input
              id="legal-representative"
              className="h-10 w-full border border-input px-2.5 text-sm"
              placeholder="Họ và tên người đại diện pháp luật"
              value={legal.representative ?? ""}
              onChange={(e) => patchLegal("representative", e.target.value)}
            />
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-brand"
              checked={Boolean(legal.bctEnabled)}
              onChange={(e) => patchLegal("bctEnabled", e.target.checked)}
            />
            <span className="text-sm">
              <strong className="font-semibold text-steel">
                Hiển thị huy hiệu Đã thông báo Bộ Công Thương (online.gov.vn) ở
                footer
              </strong>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Chỉ hiển thị trên trang công khai khi bật tùy chọn này và đã
                điền đường dẫn hồ sơ online.gov.vn hợp lệ (https:// hoặc
                http://).
              </span>
            </span>
          </label>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label
                className="text-sm font-medium"
                htmlFor="legal-bctRegistrationUrl"
              >
                URL hồ sơ trên online.gov.vn
              </label>
              <input
                id="legal-bctRegistrationUrl"
                type="url"
                className="h-10 w-full border border-input px-2.5 text-sm"
                placeholder="http://online.gov.vn/Home/WebDetails/..."
                value={legal.bctRegistrationUrl ?? ""}
                onChange={(e) =>
                  patchLegal("bctRegistrationUrl", e.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <label
                className="text-sm font-medium"
                htmlFor="legal-bctBadgeLabel"
              >
                Nhãn huy hiệu (tùy chọn)
              </label>
              <input
                id="legal-bctBadgeLabel"
                className="h-10 w-full border border-input px-2.5 text-sm"
                placeholder="Đã thông báo Bộ Công Thương"
                value={legal.bctBadgeLabel ?? ""}
                onChange={(e) => patchLegal("bctBadgeLabel", e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border border-dashed border-border bg-[#F8FAFB] px-4 py-3 text-xs text-muted-foreground">
            <span className="font-medium text-steel">Trang chính sách:</span>
            <Link
              href="/chinh-sach-bao-mat"
              target="_blank"
              className="underline hover:text-brand-deep"
            >
              /chinh-sach-bao-mat
            </Link>
            <span>·</span>
            <Link
              href="/dieu-khoan-su-dung"
              target="_blank"
              className="underline hover:text-brand-deep"
            >
              /dieu-khoan-su-dung
            </Link>
            <span>·</span>
            <Link
              href="/chinh-sach-khieu-nai"
              target="_blank"
              className="underline hover:text-brand-deep"
            >
              /chinh-sach-khieu-nai
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save(content)}
          className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {saving ? "Đang lưu…" : "Lưu liên hệ & pháp lý"}
        </button>
        {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </AdminShell>
  );
}
