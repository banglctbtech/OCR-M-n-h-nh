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
    title:
      lang === "en"
        ? "Privacy & Drawing Confidentiality (NDA) Policy"
        : "Chính sách bảo mật thông tin & NDA",
    description:
      lang === "en"
        ? "How Thach Bich Co., Ltd (TBTech) collects, protects, and handles B2B RFQ contact information, factory layouts, and engineering drawings."
        : "Quy định thu thập, sử dụng và bảo mật thông tin liên hệ, yêu cầu báo giá (RFQ), bản vẽ kỹ thuật và tài liệu nhà máy tại Công ty TNHH Thạch Bích (TBTech).",
    path: "/chinh-sach-bao-mat",
    lang,
  });
}

const SECTIONS: LegalSection[] = [
  {
    titleVi: "Phạm vi và mục đích thu thập thông tin",
    titleEn: "Scope & Purpose of Information Collection",
    paragraphsVi: [
      "Website TBTech là kênh giới thiệu năng lực kỹ thuật và tiếp nhận yêu cầu tư vấn/báo giá (RFQ) dành cho khách hàng doanh nghiệp (B2B) và nhà máy sản xuất. Chúng tôi chỉ thu thập thông tin do khách hàng chủ động cung cấp qua form tư vấn, email, điện thoại hoặc Zalo.",
    ],
    paragraphsEn: [
      "The TBTech website serves as a B2B engineering showcase and technical consultation / RFQ intake channel for industrial plants. We collect only information voluntarily submitted by business contacts via our RFQ form, email, phone, or Zalo.",
    ],
    bulletsVi: [
      "Thông tin liên hệ công việc: họ tên, tên công ty/nhà máy, email công việc, số điện thoại.",
      "Thông tin phạm vi dự án: ngành sản xuất, nhóm giải pháp quan tâm và mô tả bài toán kỹ thuật.",
      "Mục đích sử dụng duy nhất: phản hồi tư vấn kỹ thuật, sắp xếp khảo sát hiện trường và lập phương án báo giá theo yêu cầu của khách hàng.",
    ],
    bulletsEn: [
      "Business contact details: full name, company/plant name, business email, and phone number.",
      "Project scope context: manufacturing sector, solution line of interest, and technical requirements.",
      "Sole purpose: responding to technical inquiries, arranging site surveys, and preparing scoped engineering proposals and quotations.",
    ],
  },
  {
    titleVi: "Bảo mật bản vẽ kỹ thuật và thỏa thuận NDA",
    titleEn: "Drawing Confidentiality & NDA Readiness",
    paragraphsVi: [
      "TBTech hiểu rằng bản vẽ cơ khí, sơ đồ layout dây chuyền, thông số sản phẩm và quy trình sản xuất là tài sản mật của nhà máy (đặc biệt với các doanh nghiệp FDI và chuỗi cung ứng Tier-1).",
      "Trước khi khách hàng gửi bản vẽ CAD/2D/3D, tiêu chuẩn kỹ thuật chi tiết hoặc hình ảnh dây chuyền nội bộ, Công ty TNHH Thạch Bích sẵn sàng ký kết Thỏa thuận bảo mật thông tin (NDA) song phương theo mẫu của khách hàng hoặc mẫu chuẩn hai bên thống nhất.",
    ],
    paragraphsEn: [
      "TBTech recognizes that mechanical drawings, line layouts, product tolerances, and manufacturing workflows are confidential plant assets—especially for FDI manufacturers and Tier-1 suppliers.",
      "Prior to receiving detailed CAD/2D/3D drawings, technical specifications, or internal factory photos, Thach Bich Co., Ltd is ready to execute a mutual Non-Disclosure Agreement (NDA) using either the client's template or an agreed standard form.",
    ],
  },
  {
    titleVi: "Phạm vi tiếp cận và cam kết không chia sẻ trái phép",
    titleEn: "Access Control & Non-Disclosure Commitment",
    paragraphsVi: [
      "Thông tin yêu cầu tư vấn và tài liệu kỹ thuật chỉ được phân quyền cho đội ngũ kỹ sư, bộ phận báo giá và quản lý dự án trực tiếp phụ trách yêu cầu của khách hàng.",
      "TBTech cam kết không bán, trao đổi hoặc tiết lộ thông tin liên hệ và tài liệu dự án của khách hàng cho bên thứ ba vì mục đích thương mại không liên quan, trừ trường hợp có sự đồng ý bằng văn bản của khách hàng hoặc theo yêu cầu hợp pháp của cơ quan nhà nước có thẩm quyền.",
    ],
    paragraphsEn: [
      "Submitted inquiry details and technical files are restricted to TBTech engineering, quotation, and project personnel directly involved in scoping your request.",
      "TBTech does not sell, rent, or disclose client contact details or project files to unrelated third parties, except with written authorization from the client or where required by applicable Vietnamese law.",
    ],
  },
  {
    titleVi: "Lưu trữ, chỉnh sửa và yêu cầu xóa dữ liệu",
    titleEn: "Retention, Correction & Deletion Requests",
    paragraphsVi: [
      "Thông tin liên hệ B2B được lưu trữ trong thời gian cần thiết để trao đổi kỹ thuật, triển khai hợp đồng và hỗ trợ bảo trì sau bàn giao.",
      "Khách hàng có quyền yêu cầu kiểm tra, cập nhật hoặc xóa thông tin liên hệ/tài liệu đã gửi bất kỳ lúc nào bằng cách gửi email hoặc gọi trực tiếp đến đầu mối liên hệ chính thức của Công ty TNHH Thạch Bích hiển thị bên cạnh.",
    ],
    paragraphsEn: [
      "Business contact records are retained only as long as necessary to support technical scoping, contract execution, and post-commissioning service.",
      "You may request access to, correction of, or deletion of your submitted contact records or project documents at any time via the official email or hotline listed on this page.",
    ],
  },
];

export default async function PrivacyPolicyPage({ searchParams }: PageProps) {
  const [sp, content] = await Promise.all([searchParams, getContent()]);
  const lang = resolveLang(sp.lang);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: lang === "en" ? "Home" : "Trang chủ", path: "/" },
    {
      name:
        lang === "en"
          ? "Privacy & NDA Policy"
          : "Chính sách bảo mật & NDA",
      path: "/chinh-sach-bao-mat",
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
        currentPath="/chinh-sach-bao-mat"
        kickerVi="Pháp lý · Bảo mật B2B"
        kickerEn="Legal · B2B Confidentiality"
        titleVi="Chính sách bảo mật thông tin & NDA"
        titleEn="Privacy & Drawing Confidentiality Policy"
        leadVi="Nguyên tắc thu thập, sử dụng và bảo vệ thông tin liên hệ cũng như bản vẽ, tài liệu kỹ thuật nhà máy khi trao đổi với Công ty TNHH Thạch Bích (TBTech)."
        leadEn="Principles governing how Thach Bich Co., Ltd (TBTech) collects, uses, and protects business contact records, drawings, and factory documentation."
        sections={SECTIONS}
        contact={content.contact}
        legal={content.legal}
      />
      <SiteFooterV2 contact={content.contact} legal={content.legal} />
    </SiteShell>
  );
}
