import type {
  SiteCapability,
  SiteIndustry,
  SolutionPillarId,
} from "@/lib/content/types";

/** Stable default capabilities (from prior dictionary VI/EN). */
export const DEFAULT_CAPABILITIES: SiteCapability[] = [
  {
    id: "cap-phan-tich-yeu-cau",
    titleVi: "Phân tích yêu cầu",
    titleEn: "Requirement Analysis",
    bodyVi:
      "Khảo sát hiện trường — chu kỳ, layout, ergonomics và tiêu chí nghiệm thu cho Production & Engineering.",
    bodyEn:
      "Site survey — cycle targets, layout, ergonomics, and acceptance criteria for Production & Engineering.",
    sortOrder: 0,
  },
  {
    id: "cap-thiet-ke-co-khi",
    titleVi: "Thiết kế cơ khí",
    titleEn: "Mechanical Engineering",
    bodyVi:
      "Khung máy, jig/fixture, cơ cấu truyền động và chi tiết gia công chính xác.",
    bodyEn: "Frames, jig/fixture design, drive mechanisms, and precision parts.",
    sortOrder: 1,
  },
  {
    id: "cap-thiet-ke-dien",
    titleVi: "Thiết kế điện",
    titleEn: "Electrical Engineering",
    bodyVi: "Tủ điện, cảm biến, servo/inverter và sơ đồ đấu nối an toàn.",
    bodyEn: "Panels, sensing, motion drives, and safe interconnection design.",
    sortOrder: 2,
  },
  {
    id: "cap-plc-hmi",
    titleVi: "Lập trình PLC & HMI",
    titleEn: "PLC & HMI Programming",
    bodyVi: "Logic điều khiển, giao diện vận hành và liên kết thiết bị ngoại vi.",
    bodyEn: "Control logic, operator interfaces, and peripheral device linking.",
    sortOrder: 3,
  },
  {
    id: "cap-gia-cong-lap-rap",
    titleVi: "Gia công & lắp ráp",
    titleEn: "Manufacturing & Assembly",
    bodyVi: "CNC in-house, lắp module và kiểm tra cơ khí trước khi tích hợp.",
    bodyEn: "In-house CNC, module assembly, and pre-integration checks.",
    sortOrder: 4,
  },
  {
    id: "cap-lap-dat-commissioning",
    titleVi: "Lắp đặt & commissioning",
    titleEn: "Installation & Commissioning",
    bodyVi: "Lắp đặt tại nhà máy, chỉnh thông số và bàn giao vận hành ổn định.",
    bodyEn: "On-site install, parameter tuning, and stable production handover.",
    sortOrder: 5,
  },
];

/**
 * Canonical bilingual industries for Section 05 `#nganh`.
 * Do NOT include "Khác" — that option is RFQ-only (`RFQ_OTHER_INDUSTRY`).
 */
export const DEFAULT_INDUSTRIES: SiteIndustry[] = [
  {
    id: "dien-tu-smt",
    titleVi: "Điện tử & lắp ráp SMT",
    titleEn: "Electronics & SMT Assembly",
    sortOrder: 0,
  },
  {
    id: "o-to-tier1",
    titleVi: "Ô tô & linh kiện Tier-1",
    titleEn: "Automotive & Tier-1 Components",
    sortOrder: 1,
  },
  {
    id: "co-khi-chinh-xac",
    titleVi: "Cơ khí chính xác & CNC",
    titleEn: "Precision Mechanical & CNC",
    sortOrder: 2,
  },
  {
    id: "hang-tieu-dung",
    titleVi: "Hàng tiêu dùng & đóng gói",
    titleEn: "Consumer Goods & Packaging",
    sortOrder: 3,
  },
  {
    id: "nhua-ep-phun",
    titleVi: "Nhựa & ép phun",
    titleEn: "Plastics & Injection Molding",
    sortOrder: 4,
  },
  {
    id: "thuc-pham-duoc",
    titleVi: "Thực phẩm & dược – đóng gói",
    titleEn: "Food & Pharma Packaging",
    sortOrder: 5,
  },
  {
    id: "logistics-kho-van",
    titleVi: "Logistics & kho vận nội bộ",
    titleEn: "Intralogistics & Warehousing",
    sortOrder: 6,
  },
];

/** RFQ-only fallback — never listed in Section 05. */
export const RFQ_OTHER_INDUSTRY: SiteIndustry = {
  id: "khac",
  titleVi: "Khác",
  titleEn: "Other",
  sortOrder: 999,
};

export const DEFAULT_PILLAR_BY_SOLUTION: Record<string, SolutionPillarId> = {
  "gia-cong": "machinery",
  "may-quan-mang": "machinery",
  "bang-tai": "conveyor",
  "palletizing-quan-mang": "integration",
  "agv-amr": "robotics",
  "tu-dong-lap-rap": "robotics",
  "tu-dong-day-dien": "integration",
  "tu-dong-duc": "robotics",
  "che-tao-jig": "machinery",
};

/** Solutions that should appear in Hero Engineering Scope by default. */
export const DEFAULT_HERO_SCOPE_IDS = [
  "gia-cong",
  "bang-tai",
  "agv-amr",
  "tu-dong-lap-rap",
] as const;

/** Solutions preferred for VisualStrip by default. */
export const DEFAULT_VISUAL_STRIP_IDS = [
  "bang-tai",
  "agv-amr",
  "may-quan-mang",
] as const;

export function slugifyId(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

const CANONICAL_BY_ID = new Map(
  DEFAULT_INDUSTRIES.map((industry) => [industry.id, industry]),
);

/** Rule order matters — logistics before packaging so kho/vận chuyển win. */
const FUZZY_RULES: [RegExp, string][] = [
  [/smt|điện tử|dien tu|electronics|wire harness/i, "dien-tu-smt"],
  [/ô tô|o to|automotive|tier-?1|ôto/i, "o-to-tier1"],
  [
    /cơ khí|co khi|cnc|trục|truc|bạc|bac|khuôn|khuon|đúc|duc|jig|đồ gá|do ga|chi tiết|chi tiet|phay|tiện|tien|cắt dây|cat day/i,
    "co-khi-chinh-xac",
  ],
  [
    /logistics|intralogistics|kho\s*vận|kho van|kho nội bộ|kho noi bo|vận chuyển|van chuyen|chuyển kiện|chuyen kien|warehouse|warehousing/i,
    "logistics-kho-van",
  ],
  [
    /đóng gói|dong goi|packaging|fmcg|pallet|quấn màng|quan mang|tiêu dùng|tieu dung|phân bón|phan bon|end-of-line/i,
    "hang-tieu-dung",
  ],
  [/nhựa|nhua|ép phun|ep phun|injection|plastic/i, "nhua-ep-phun"],
  [/thực phẩm|thuc pham|dược|duoc|food|pharma/i, "thuc-pham-duoc"],
  [/khác|khac|other/i, "khac"],
];

/** Fuzzy-map a legacy free-text industry tag onto a known industry id. */
export function fuzzyMatchIndustryId(
  raw: string,
  industries: SiteIndustry[] = DEFAULT_INDUSTRIES,
): string | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;

  for (const industry of industries) {
    if (industry.id === "khac") continue;
    const vi = industry.titleVi.toLowerCase();
    const en = (industry.titleEn ?? "").toLowerCase();
    if (text === vi || (en && text === en)) return industry.id;
    if (vi.length > 8 && text.includes(vi)) return industry.id;
    if (en.length > 8 && text.includes(en)) return industry.id;
  }

  for (const [re, id] of FUZZY_RULES) {
    if (!re.test(raw)) continue;
    if (id === "khac") return "khac";
    if (industries.some((i) => i.id === id) || CANONICAL_BY_ID.has(id)) {
      return id;
    }
  }

  return null;
}

/** Industries shown on public Section 05 (never `khac`). */
export function publicIndustries(industries: SiteIndustry[]): SiteIndustry[] {
  return industries.filter((item) => item.id !== "khac");
}
