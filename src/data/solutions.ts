export type SolutionId =
  | "gia-cong"
  | "may-quan-mang"
  | "bang-tai"
  | "palletizing-quan-mang"
  | "agv-amr"
  | "tu-dong-lap-rap"
  | "tu-dong-day-dien"
  | "tu-dong-duc"
  | "che-tao-jig"
  | "tu-van";

export type Solution = {
  id: SolutionId;
  titleVi: string;
  titleEn: string;
  copy: string;
  bullets: string[];
  image: string;
  imageAlt: string;
};

/**
 * Eight solution lines — bilingual labels + scope derived from the
 * TBTech Canva company deck (THACH BICH CO., LTD presentation) and
 * tbtech.com.vn capabilities. EN typo "Strech" normalized to "Stretch".
 */
export const SOLUTIONS: Solution[] = [
  {
    id: "gia-cong",
    titleVi: "Gia công cơ khí chính xác",
    titleEn: "Precision Machining",
    copy: "Gia công và kiểm tra chi tiết theo bản vẽ — từ phôi đến linh kiện / jig sẵn lắp ráp, phục vụ nhà máy nội địa và FDI.",
    bullets: [
      "CNC milling, CNC lathe (lathering), wire cutting EDM",
      "Milling / lathe / grinding thủ công bổ trợ",
      "CMM M574 kiểm tra kích thước và PCB jig / tool",
    ],
    image: "/images/solutions/solution-machining.jpg",
    imageAlt: "Máy CNC gia công kim loại chính xác",
  },
  {
    id: "may-quan-mang",
    titleVi: "Máy quấn màng",
    titleEn: "Stretch Film Machine",
    copy: "Dòng máy quấn màng pallet đa dạng — chuẩn hóa độ căng và lớp bảo vệ trước xuất kho.",
    bullets: [
      "Stretch film vertical (bàn xoay đứng)",
      "Stretch film horizontal / orbital trên băng tải",
      "Manual và heavy-duty cho kiện tải lớn",
    ],
    image: "/images/solutions/solution-stretch-film.jpg",
    imageAlt: "Máy quấn màng pallet bàn xoay công nghiệp",
  },
  {
    id: "bang-tai",
    titleVi: "Băng tải và dây chuyền",
    titleEn: "Conveyor Solution & Conveyor Line",
    copy: "Băng tải và line đồng bộ nhịp sản xuất — chuyển kiện ổn định giữa các công đoạn đóng gói và lắp ráp.",
    bullets: [
      "Z / curved / telescopic / roller / X conveyor",
      "Bàn thao tác và carton sealing conveyor",
      "Line thực tế đạt ~20 ppm theo cấu hình",
    ],
    image: "/images/solutions/solution-conveyor.jpg",
    imageAlt: "Dây chuyền băng tải công nghiệp trong nhà máy",
  },
  {
    id: "palletizing-quan-mang",
    titleVi:
      "Giải pháp trọn gói máy xếp hàng lên pallet và máy quấn màng tự động",
    titleEn: "Palletizing & Stretch Film Solution",
    copy: "Gói end-of-line: feeder pallet → palletizer → auto stretch film, có thể liên kết AGV.",
    bullets: [
      "Palletizer xếp bao / thùng theo pattern",
      "Feeder pallet tự động đầu vào",
      "Auto stretch film đồng bộ cuối line + AGV",
    ],
    image: "/images/solutions/solution-palletizing.jpg",
    imageAlt: "Robot xếp pallet và hệ thống quấn màng tự động",
  },
  {
    id: "agv-amr",
    titleVi: "AGV và AMR",
    titleEn: "AGV & AMR Solution",
    copy: "Xe tự hành AGV/AMR vận chuyển nội bộ — kéo tải hoặc chở cargo giữa kho và line.",
    bullets: [
      "AGV pulling — kéo xe / pallet theo lộ trình",
      "AGV for cargo — chở kiện / tote nội bộ",
      "Tích hợp robocar với trạm nhận–giao",
    ],
    image: "/images/solutions/solution-agv-amr.jpg",
    imageAlt: "Xe tự hành AGV và AMR trong nhà xưởng",
  },
  {
    id: "tu-dong-lap-rap",
    titleVi: "Tự động hóa cho lắp ráp",
    titleEn: "Automation Assembly",
    copy: "Máy và trạm tự động phục vụ lắp ráp / hoàn thiện — feeder, dán nhãn, hàn điểm và semi-auto.",
    bullets: [
      "Rubber seal auto feeder (~80 ppm)",
      "Auto label và semi-auto Kashime (~10 ppm)",
      "Auto spot welding và jig lắp ráp theo công đoạn",
    ],
    image: "/images/solutions/solution-assembly.jpg",
    imageAlt: "Dây chuyền lắp ráp tự động với robot công nghiệp",
  },
  {
    id: "tu-dong-day-dien",
    titleVi: "Tự động hóa cho ngành dây điện",
    titleEn: "Automation for Wire Harness",
    copy: "Tự động hóa gia công và kiểm tra bó dây — jig định tuyến, ép đầu và checker theo lot harness.",
    bullets: [
      "Jig & tool định vị / định tuyến bó dây",
      "Test jig và checker theo yêu cầu khách FDI",
      "Chuẩn hóa chu kỳ cắt – ép cos – kiểm tra",
    ],
    image: "/images/solutions/solution-wire-harness.jpg",
    imageAlt: "Trạm tự động hóa gia công dây điện harness",
  },
  {
    id: "tu-dong-duc",
    titleVi: "Tự động hóa cho ngành đúc",
    titleEn: "Automation for Mold",
    copy: "Cell tự động hỗ trợ đúc / gia công khuôn — robot 6 trục, camera guide và jig processing.",
    bullets: [
      "6-axis robot input / output quanh cell",
      "Camera guide và XZ auto hand",
      "Jig for processing trên line CNC milling lớn",
    ],
    image: "/images/solutions/solution-mold.jpg",
    imageAlt: "Cell tự động hóa đúc khuôn với robot công nghiệp",
  },
];

/** Quote dropdown: 8 solutions + jig + overall consulting. */
export const QUOTE_OPTIONS: { value: SolutionId; label: string }[] = [
  ...SOLUTIONS.map((s) => ({ value: s.id, label: s.titleVi })),
  { value: "che-tao-jig", label: "Chế tạo jig" },
  { value: "tu-van", label: "Tư vấn tổng thể / kết hợp nhiều giải pháp" },
];

export const QUOTE_OPTION_VALUES = new Set(
  QUOTE_OPTIONS.map((o) => o.value),
);

export const SOLUTION_BY_ID = Object.fromEntries(
  SOLUTIONS.map((s) => [s.id, s]),
) as Record<(typeof SOLUTIONS)[number]["id"], Solution>;
