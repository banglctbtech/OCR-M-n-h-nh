import { PROJECT_FILTERS, PROJECTS } from "@/data/projects";
import { QUOTE_OPTIONS, SOLUTIONS } from "@/data/solutions";
import { CONTACT } from "@/lib/contact";
import { normalizeSiteContent } from "@/lib/content/normalize";
import {
  DEFAULT_CAPABILITIES,
  DEFAULT_HERO_SCOPE_IDS,
  DEFAULT_INDUSTRIES,
  DEFAULT_PILLAR_BY_SOLUTION,
  DEFAULT_VISUAL_STRIP_IDS,
} from "@/lib/content/seed-entities";
import type { SiteContent, SiteLegal } from "@/lib/content/types";

export const DEFAULT_LEGAL: SiteLegal = {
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

export function buildDefaultContent(): SiteContent {
  const solutions = SOLUTIONS.map((s, index) => ({
    ...s,
    pillarId: DEFAULT_PILLAR_BY_SOLUTION[s.id],
    industryIds: [] as string[],
    capabilityIds: [] as string[],
    showInHeroScope: (DEFAULT_HERO_SCOPE_IDS as readonly string[]).includes(
      s.id,
    ),
    showInVisualStrip: (
      DEFAULT_VISUAL_STRIP_IDS as readonly string[]
    ).includes(s.id),
    sortOrder: index,
  }));

  const base = {
    version: 1,
    updatedAt: new Date().toISOString(),
    hero: {
      brandName: "Thạch Bích",
      brandTag: "Tbtech",
      headline: "Tự động hóa & cơ khí chính xác cho nhà máy Việt Nam",
      supporting:
        "Ba trụ cột — tự động hóa nhà xưởng, gia công cơ khí chính xác và chế tạo jig — giúp nhà máy FDI kiểm soát phạm vi giao hàng, ổn định nhịp line và xác nhận khả thi cơ·điện·PLC trước khi đầu tư.",
      primaryCtaLabel: "Yêu cầu tư vấn kỹ thuật",
      primaryCtaHref: "#contact",
      secondaryCtaLabel: "Xem các giải pháp",
      secondaryCtaHref: "#giai-phap",
      image: "/images/hero-factory.jpg",
      imageAlt:
        "Nhà xưởng gia công CNC hiện đại với ánh sáng công nghiệp sắc nét",
    },
    solutions,
    capabilities: DEFAULT_CAPABILITIES.map((c) => ({ ...c })),
    industries: DEFAULT_INDUSTRIES.map((i) => ({ ...i })),
    projects: PROJECTS.map((p) => ({ ...p })),
    projectFilters: PROJECT_FILTERS.map((f) => ({ ...f })),
    about: {
      kicker: "Vì sao chọn Thạch Bích",
      title: "Năng lực cơ khí và tự động hóa gắn với nhà máy thực tế",
      body: "Công ty TNHH Thạch Bích (TBTech) cung cấp giải pháp toàn diện về tự động hóa nhà xưởng — module hóa, gia công chính xác và thiết bị end-of-line. Định hướng: Quality · Delivery · Cost · Service · Engineering.",
      bullets: [
        "Xưởng ~1.300 m², đội ngũ kỹ thuật triển khai cho khách nội địa & FDI",
        "Năng lực CNC / jig & tool / conveyor / AGV / automation machine",
        "Hỗ trợ sau bàn giao — bám sát chu kỳ sản xuất thực tế của nhà máy",
      ],
      image: "/images/about-capability.jpg",
      imageAlt: "Kỹ sư kiểm tra chi tiết cơ khí chính xác bằng thước cặp",
    },
    contact: { ...CONTACT },
    legal: { ...DEFAULT_LEGAL },
    quoteOptions: QUOTE_OPTIONS.map((o) => ({ ...o })),
    quoteIntro:
      "Chọn đúng dòng giải pháp trong tám hạng mục — đội ngũ Thạch Bích phản hồi phạm vi và hướng báo giá phù hợp. Bản xem thử lưu cục bộ (không gửi lên máy chủ thật).",
  };

  return normalizeSiteContent(base);
}
