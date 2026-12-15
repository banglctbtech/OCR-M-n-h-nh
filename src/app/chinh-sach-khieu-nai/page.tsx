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
        ? "Technical Inquiry & Complaint Handling Policy"
        : "Chính sách tiếp nhận yêu cầu kỹ thuật & giải quyết khiếu nại",
    description:
      lang === "en"
        ? "Official channels and structured procedure for B2B technical support, quotation clarifications, and complaint resolution at TBTech."
        : "Kênh tiếp nhận chính thức và quy trình xử lý phản hồi kỹ thuật, bảo hành, commissioning và khiếu nại khách hàng doanh nghiệp tại TBTech.",
    path: "/chinh-sach-khieu-nai",
    lang,
  });
}

const SECTIONS: LegalSection[] = [
  {
    titleVi: "Phạm vi áp dụng",
    titleEn: "Scope",
    paragraphsVi: [
      "Chính sách này quy định đầu mối và quy trình tiếp nhận, phản hồi mọi yêu cầu làm rõ báo giá, hỗ trợ kỹ thuật, bảo hành – bảo trì thiết bị sau commissioning hoặc khiếu nại liên quan đến chất lượng dịch vụ của Công ty TNHH Thạch Bích (TBTech).",
    ],
    paragraphsEn: [
      "This policy defines the official channels and resolution workflow for quotation clarifications, post-commissioning technical support, warranty/maintenance matters, and service complaints involving Thach Bich Co., Ltd (TBTech).",
    ],
  },
  {
    titleVi: "Kênh tiếp nhận chính thức",
    titleEn: "Official Intake Channels",
    paragraphsVi: [
      "Khách hàng và đối tác có thể gửi phản hồi hoặc yêu cầu hỗ trợ kỹ thuật qua các kênh chính thức hiển thị ở cột bên cạnh (Hotline, Email công việc, Zalo kỹ thuật hoặc văn bản gửi trực tiếp về địa chỉ xưởng/văn phòng).",
      "Để rút ngắn thời gian xác minh, vui lòng đính kèm tên công ty, mã dự án/hợp đồng (nếu có), mô tả hiện tượng kỹ thuật và thông tin người phụ trách tại nhà máy.",
    ],
    paragraphsEn: [
      "Clients and partners may submit technical inquiries or complaints via the official channels listed alongside this policy (Hotline, business Email, technical Zalo, or written correspondence to our office/workshop address).",
      "To accelerate engineering review, please include your company name, contract or project reference (if applicable), description of the issue, and on-site engineering contact.",
    ],
  },
  {
    titleVi: "Quy trình xử lý 4 bước",
    titleEn: "Four-Step Resolution Workflow",
    paragraphsVi: [
      "Mọi yêu cầu kỹ thuật và khiếu nại được ghi nhận và xử lý minh bạch giữa hai bên theo trình tự sau:",
    ],
    paragraphsEn: [
      "Every technical request or complaint is logged and resolved transparently through the following four steps:",
    ],
    bulletsVi: [
      "Bước 1 — Tiếp nhận & xác nhận: Ghi nhận đầy đủ nội dung phản hồi và đầu mối kỹ thuật phía khách hàng.",
      "Bước 2 — Kiểm tra kỹ thuật & đối chiếu hồ sơ: Kỹ sư rà soát biên bản nghiệm thu FAT/SAT, bản vẽ thiết kế, điều khoản bảo hành trong hợp đồng hoặc khảo sát trực tiếp tại nhà máy khi cần thiết.",
      "Bước 3 — Đề xuất phương án xử lý bằng văn bản: Thống nhất biện pháp khắc phục kỹ thuật, lịch điều chỉnh/thay thế linh kiện hoặc phương án bồi hoàn theo đúng cam kết hợp đồng.",
      "Bước 4 — Thực hiện, nghiệm thu lại & đóng hồ sơ: Hoàn tất khắc phục, xác nhận vận hành ổn định cùng đại diện nhà máy và lưu hồ sơ bảo trì.",
    ],
    bulletsEn: [
      "Step 1 — Intake & acknowledgment: Log the issue details and confirm the plant's technical point of contact.",
      "Step 2 — Engineering review & verification: Engineers inspect FAT/SAT records, drawings, contractual warranty terms, or conduct an on-site check when required.",
      "Step 3 — Written resolution proposal: Agree on technical corrective actions, service schedule, or contractual remedies in writing.",
      "Step 4 — Execution, re-verification & closure: Complete corrective work, verify stable line operation with the plant team, and archive maintenance notes.",
    ],
  },
  {
    titleVi: "Nguyên tắc giải quyết tranh chấp",
    titleEn: "Dispute Resolution Principle",
    paragraphsVi: [
      "TBTech luôn ưu tiên giải quyết mọi vướng mắc trên tinh thần hợp tác kỹ thuật thiện chí, minh bạch và tôn trọng các điều khoản đã thỏa thuận trong hợp đồng kinh tế. Trong trường hợp hai bên không đạt được thỏa thuận qua thương lượng, tranh chấp sẽ được giải quyết theo đúng điều khoản giải quyết tranh chấp của hợp đồng và quy định pháp luật Việt Nam hiện hành.",
    ],
    paragraphsEn: [
      "TBTech prioritizes resolving all issues through good-faith engineering collaboration and strict adherence to signed contract terms. Where mutual negotiation does not reach resolution, disputes are handled in accordance with the contract's dispute-resolution clause and applicable Vietnamese law.",
    ],
  },
];

export default async function ComplaintPolicyPage({ searchParams }: PageProps) {
  const [sp, content] = await Promise.all([searchParams, getContent()]);
  const lang = resolveLang(sp.lang);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: lang === "en" ? "Home" : "Trang chủ", path: "/" },
    {
      name:
        lang === "en"
          ? "Technical Inquiry & Complaint Handling"
          : "Chính sách tiếp nhận & khiếu nại",
      path: "/chinh-sach-khieu-nai",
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
        currentPath="/chinh-sach-khieu-nai"
        kickerVi="Pháp lý · Hỗ trợ & Khiếu nại"
        kickerEn="Legal · Support & Resolution"
        titleVi="Chính sách tiếp nhận yêu cầu kỹ thuật & giải quyết khiếu nại"
        titleEn="Technical Inquiry & Complaint Handling Policy"
        leadVi="Đầu mối chính thức và quy trình 4 bước xử lý phản hồi kỹ thuật, bảo hành – commissioning và khiếu nại đối tác B2B tại Công ty TNHH Thạch Bích (TBTech)."
        leadEn="Official channels and four-step workflow for resolving B2B technical inquiries, commissioning/warranty feedback, and client complaints at Thach Bich Co., Ltd (TBTech)."
        sections={SECTIONS}
        contact={content.contact}
        legal={content.legal}
      />
      <SiteFooterV2 contact={content.contact} legal={content.legal} />
    </SiteShell>
  );
}
