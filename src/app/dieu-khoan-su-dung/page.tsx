import type { Metadata } from "next";
import {
  LegalPageContent,
  type LegalSection,
} from "@/components/site/legal-page-shell";
import { SiteFooterV2 } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { SiteShell } from "@/components/site/site-shell";
import type { Lang } from "@/lib/content/localize";
import { getContent } from "@/lib/content/store";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

function resolveLang(raw: string | string[] | undefined): Lang {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return val === "en" ? "en" : "vi";
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLang(sp.lang);
  return buildPageMetadata({
    title: lang === "en" ? "Terms of Use" : "Điều khoản sử dụng",
    description:
      lang === "en"
        ? "Terms governing the use of the TBTech (Thach Bich Co., Ltd) B2B engineering website and technical information."
        : "Điều khoản sử dụng website giới thiệu năng lực tự động hóa và cơ khí chính xác của Công ty TNHH Thạch Bích (TBTech).",
    path: "/dieu-khoan-su-dung",
    lang,
  });
}

const SECTIONS: LegalSection[] = [
  {
    titleVi: "Tính chất website B2B giới thiệu năng lực",
    titleEn: "Nature of This B2B Showcase Website",
    paragraphsVi: [
      "Website này do Công ty TNHH Thạch Bích (TBTech) vận hành nhằm giới thiệu giải pháp tự động hóa công nghiệp, gia công cơ khí chính xác, dự án tiêu biểu và tiếp nhận yêu cầu tư vấn kỹ thuật (RFQ).",
      "Website không thực hiện chức năng đặt hàng trực tuyến, giỏ hàng bán lẻ hay thanh toán điện tử. Mọi giao dịch thương mại giữa TBTech và khách hàng được xác lập thông qua báo giá chính thức và hợp đồng kinh tế ký kết riêng giữa hai bên.",
    ],
    paragraphsEn: [
      "This website is operated by Thach Bich Co., Ltd (TBTech) to present industrial automation solutions, precision machining capabilities, representative projects, and to receive B2B technical consultation (RFQ) requests.",
      "This site does not provide online retail checkout, shopping carts, or electronic payment processing. All commercial engagements are governed exclusively by formal written quotations and signed engineering contracts.",
    ],
  },
  {
    titleVi: "Thông số kỹ thuật và tính tham khảo",
    titleEn: "Reference Nature of Technical Information",
    paragraphsVi: [
      "Hình ảnh, video vận hành và mô tả giải pháp trên website phản ánh năng lực thực tế và các cấu hình tiêu biểu. Do mỗi dây chuyền nhà máy có đặc thù riêng về sản phẩm, chu kỳ (cycle time), mặt bằng và tiêu chuẩn an toàn, mọi thông số thiết kế, phạm vi giao hàng, tiêu chí nghiệm thu FAT/SAT và tiến độ cụ thể chỉ có giá trị ràng buộc khi được ghi nhận trong hồ sơ kỹ thuật và hợp đồng đã ký.",
    ],
    paragraphsEn: [
      "Photographs, machine videos, and solution descriptions illustrate real engineering capabilities and representative builds. Because every manufacturing line has specific product, cycle-time, layout, and safety requirements, binding technical specifications, delivery scope, FAT/SAT criteria, and schedules apply only as documented in signed proposals and contracts.",
    ],
  },
  {
    titleVi: "Quyền sở hữu trí tuệ",
    titleEn: "Intellectual Property",
    paragraphsVi: [
      "Nhãn hiệu TBTech, logo, hình ảnh thiết bị/xưởng sản xuất, video và nội dung kỹ thuật đăng tải trên website thuộc quyền sở hữu hoặc quyền sử dụng hợp pháp của Công ty TNHH Thạch Bích.",
      "Nghiêm cấm sao chép, chỉnh sửa hoặc sử dụng lại nội dung, hình ảnh của website cho mục đích thương mại gây nhầm lẫn mà không có sự đồng ý trước bằng văn bản.",
    ],
    paragraphsEn: [
      "The TBTech name, logo, workshop and equipment photography, videos, and technical copy published on this site belong to or are lawfully used by Thach Bich Co., Ltd.",
      "Unauthorized reproduction, modification, or misleading commercial reuse of site materials without prior written consent is prohibited.",
    ],
  },
  {
    titleVi: "Luật áp dụng và cập nhật điều khoản",
    titleEn: "Governing Law & Updates",
    paragraphsVi: [
      "Điều khoản sử dụng này được điều chỉnh bởi pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam. TBTech có thể cập nhật nội dung điều khoản để phù hợp với hoạt động thực tế và quy định pháp luật hiện hành mà không cần thông báo trước; phiên bản hiệu lực là phiên bản đang hiển thị trên trang này.",
    ],
    paragraphsEn: [
      "These Terms of Use are governed by the laws of the Socialist Republic of Vietnam. TBTech may update these terms to reflect operational or regulatory changes; the currently published version on this page applies.",
    ],
  },
];

export default async function TermsOfUsePage({ searchParams }: PageProps) {
  const [sp, content] = await Promise.all([searchParams, getContent()]);
  const lang = resolveLang(sp.lang);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: lang === "en" ? "Home" : "Trang chủ", path: "/" },
    {
      name: lang === "en" ? "Terms of Use" : "Điều khoản sử dụng",
      path: "/dieu-khoan-su-dung",
    },
  ]);

  return (
    <SiteShell initialLang={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteNav />
      <LegalPageContent
        currentPath="/dieu-khoan-su-dung"
        kickerVi="Pháp lý · Quy định truy cập"
        kickerEn="Legal · Site Usage"
        titleVi="Điều khoản sử dụng"
        titleEn="Terms of Use"
        leadVi="Các điều kiện chung khi truy cập thông tin kỹ thuật và gửi yêu cầu tư vấn trên website Công ty TNHH Thạch Bích (TBTech)."
        leadEn="General terms applicable to browsing technical information and submitting consultation requests on the Thach Bich Co., Ltd (TBTech) website."
        sections={SECTIONS}
        contact={content.contact}
        legal={content.legal}
      />
      <SiteFooterV2 contact={content.contact} legal={content.legal} />
    </SiteShell>
  );
}
