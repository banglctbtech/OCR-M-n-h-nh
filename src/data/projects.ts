import type { SolutionId } from "@/data/solutions";

/** Project category aligned to the 8 solution lines (+ jig). */
export type ProjectCategory =
  | "gia-cong"
  | "may-quan-mang"
  | "bang-tai"
  | "palletizing-quan-mang"
  | "agv-amr"
  | "tu-dong-lap-rap"
  | "tu-dong-day-dien"
  | "tu-dong-duc"
  | "che-tao-jig";

export type ProjectCase = {
  id: string;
  name: string;
  category: ProjectCategory;
  industry: string;
  outcome: string;
  detail: string;
  image: string;
  imageAlt: string;
  sourceUrl: string;
  quoteValue: SolutionId;
};

export const PROJECTS: ProjectCase[] = [
  {
    id: "cnc-milling",
    name: "Gia công phay CNC",
    category: "gia-cong",
    industry: "Cơ khí chính xác · Chi tiết máy",
    outcome:
      "Phay CNC theo bản vẽ kỹ thuật với chu kỳ kiểm tra chất lượng — phục vụ chi tiết cần dung sai chặt.",
    detail:
      "Dịch vụ phay CNC với máy gia công hiện đại, kiểm soát dung sai và bề mặt theo yêu cầu lot.",
    image: "/images/projects/cnc-mill.jpg",
    imageAlt: "Máy phay CNC đang gia công kim loại",
    sourceUrl:
      "https://tbtech.com.vn/gia-cong-phay-cnc-nhanh-chong-chuyen-nghiep/",
    quoteValue: "gia-cong",
  },
  {
    id: "cnc-turning",
    name: "Tiện CNC",
    category: "gia-cong",
    industry: "Trục · Bạc · Chi tiết xoay",
    outcome:
      "Tiện CNC các chi tiết tròn xoay theo lot sản xuất, kiểm soát bề mặt và kích thước trước lắp ráp.",
    detail:
      "Tiện CNC phục vụ trục, bạc và chi tiết xoay — kiểm soát kích thước theo bản vẽ.",
    image: "/images/projects/cnc-lathe.jpg",
    imageAlt: "Máy tiện CNC gia công chi tiết kim loại",
    sourceUrl: "https://tbtech.com.vn/tien-cnc/",
    quoteValue: "gia-cong",
  },
  {
    id: "cnc-wire",
    name: "Cắt dây CNC",
    category: "gia-cong",
    industry: "Khuôn mẫu · Biên dạng phức tạp",
    outcome:
      "Cắt dây CNC cho biên dạng khó gia công phay thường — độ hoàn thiện cao cho khuôn và chi tiết mỏng.",
    detail:
      "Cắt dây EDM / CNC cho chi tiết biên dạng phức tạp và linh kiện yêu cầu độ chính xác cao.",
    image: "/images/projects/cnc-wire.jpg",
    imageAlt: "Máy cắt dây CNC gia công chi tiết kim loại",
    sourceUrl: "https://tbtech.com.vn/cat-day-cnc/",
    quoteValue: "gia-cong",
  },
  {
    id: "wrap-tbmqm",
    name: "Máy quấn màng pallet TBMQM-150-200-2T",
    category: "may-quan-mang",
    industry: "Đóng gói pallet công nghiệp",
    outcome:
      "Bàn xoay và cụm quấn màng xử lý kiện lớn đến cao 2 m, chuẩn hóa lớp màng bảo vệ trước vận chuyển.",
    detail:
      "Máy quấn màng pallet TBMQM phục vụ kiện công nghiệp kích thước lớn, chuẩn hóa độ căng màng.",
    image: "/images/projects/wrap-tbmqm.jpg",
    imageAlt: "Máy quấn màng pallet bàn xoay công nghiệp",
    sourceUrl: "https://tbtech.com.vn/may-quan-mang-pallet-tbmqm-150-200-2t/",
    quoteValue: "may-quan-mang",
  },
  {
    id: "pallet-wrap-md2021",
    name: "Máy quấn màng pallet MD 2021 VER01",
    category: "may-quan-mang",
    industry: "Đóng gói cuối dây chuyền",
    outcome:
      "Nhận pallet, ép phẳng bốn mặt rồi quấn màng tự động — giữ kiện ổn định trước xuất kho.",
    detail:
      "Dây chuyền nhận pallet tự động, ép bốn mặt và quấn màng theo chu kỳ trước vận chuyển.",
    image: "/images/projects/pallet-wrap.jpg",
    imageAlt: "Hệ thống quấn màng pallet tự động",
    sourceUrl:
      "https://tbtech.com.vn/may-quan-mang-pallet-va-ep-coc-4-goc-tu-dong-md-2021-ver01-auto-transfer-pallet/",
    quoteValue: "may-quan-mang",
  },
  {
    id: "conveyor-line",
    name: "Băng tải đồng bộ dây chuyền đóng gói",
    category: "bang-tai",
    industry: "Logistics nội bộ · Chuyển kiện",
    outcome:
      "Băng tải nối các trạm đóng gói — chuyển hướng, đệm và đồng bộ nhịp giữa công đoạn.",
    detail:
      "Giải pháp băng tải và layout dây chuyền theo mặt bằng nhà máy, tích hợp cảm biến và trạm đệm.",
    image: "/images/solutions/solution-conveyor.jpg",
    imageAlt: "Dây chuyền băng tải công nghiệp",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "bang-tai",
  },
  {
    id: "bag-palletizing-line",
    name: "Dây chuyền bốc xếp bao tự động",
    category: "palletizing-quan-mang",
    industry: "Đóng gói · Phân bón / logistics nội bộ",
    outcome:
      "Robot và băng tải thay thế xếp bao thủ công: kiểm tra khối lượng, xếp pallet đồng đều, nâng nhịp xuất hàng.",
    detail:
      "Hệ thống kiểm tra khối lượng và bốc xếp bao tự động giúp chuẩn hóa pallet và giảm lao động nặng.",
    image: "/images/projects/bag-line.jpg",
    imageAlt: "Robot xếp bao trên dây chuyền đóng gói tự động",
    sourceUrl: "https://tbtech.com.vn/day-chuyen-boc-xep-bao-tu-dong/",
    quoteValue: "palletizing-quan-mang",
  },
  {
    id: "pallet-stretch-pack",
    name: "Gói xếp pallet + quấn màng cuối line",
    category: "palletizing-quan-mang",
    industry: "End-of-line packaging",
    outcome:
      "Tổ hợp xếp hàng lên pallet và quấn màng tự động — một nhịp từ kiện rời đến pallet sẵn xuất.",
    detail:
      "Giải pháp trọn gói cuối dây chuyền: palletizing pattern + stretch film, liên kết băng tải / AGV.",
    image: "/images/solutions/solution-palletizing.jpg",
    imageAlt: "Robot xếp pallet kết hợp máy quấn màng",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "palletizing-quan-mang",
  },
  {
    id: "agv-no-guide",
    name: "Xe tự hành AGV không vạch chỉ đường",
    category: "agv-amr",
    industry: "Vận chuyển nội bộ nhà máy",
    outcome:
      "AGV định hướng linh hoạt trong nhà xưởng, giảm phụ thuộc vạch cố định và hỗ trợ luồng vật tư.",
    detail:
      "Giải pháp AGV linh hoạt giúp điều chỉnh lộ trình nội bộ mà không phụ thuộc hoàn toàn vào vạch dẫn.",
    image: "/images/projects/agv.jpg",
    imageAlt: "Xe tự hành AGV trong môi trường sản xuất",
    sourceUrl:
      "https://tbtech.com.vn/xe-tu-hanh-agv-chay-khong-dung-vach-chi-duong/",
    quoteValue: "agv-amr",
  },
  {
    id: "amr-fleet",
    name: "AMR vận chuyển tote giữa các công đoạn",
    category: "agv-amr",
    industry: "Kho nội bộ · Lắp ráp",
    outcome:
      "AMR điều phối tote / pallet nhỏ giữa kho và line — rút ngắn thời gian chờ vật tư.",
    detail:
      "Triển khai AMR kết hợp trạm nhận-giao, phù hợp nhà máy cần linh hoạt lộ trình hơn AGV cố định.",
    image: "/images/solutions/solution-agv-amr.jpg",
    imageAlt: "Đội xe AMR vận chuyển trong nhà xưởng",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "agv-amr",
  },
  {
    id: "assembly-cell",
    name: "Trạm lắp ráp tự động với jig và robot",
    category: "tu-dong-lap-rap",
    industry: "Lắp ráp cơ khí / linh kiện",
    outcome:
      "Cell lắp ráp tích hợp jig định vị, robot và kiểm tra inline — tăng nhịp và độ lặp lại.",
    detail:
      "Thiết kế trạm lắp ráp theo công đoạn: đồ gá, cơ cấu vặn/ép và cảm biến kiểm tra tại chỗ.",
    image: "/images/solutions/solution-assembly.jpg",
    imageAlt: "Trạm lắp ráp tự động với robot công nghiệp",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "tu-dong-lap-rap",
  },
  {
    id: "jig-cutting-1910",
    name: "Máy cắt tem nhãn JIG CUTTING 1910-CVN-JCT-0",
    category: "tu-dong-lap-rap",
    industry: "Jig tự động · Điện tử / linh kiện",
    outcome:
      "Trạm jig cắt tem tích hợp cảm biến và định vị — ổn định chu kỳ, giảm sai lệch khi đổi lot.",
    detail:
      "Trạm jig automation cắt tem nhãn với cảm biến và định vị cho dây chuyền cần độ lặp lại cao.",
    image: "/images/projects/jig-cutting.jpg",
    imageAlt: "Trạm jig cắt tem tự động trong nhà máy",
    sourceUrl:
      "https://tbtech.com.vn/may-cat-tem-nhan-jig-cutting-automation-1910-cvn-jct-0/",
    quoteValue: "tu-dong-lap-rap",
  },
  {
    id: "wire-harness-cell",
    name: "Trạm tự động hóa gia công dây harness",
    category: "tu-dong-day-dien",
    industry: "Wire harness · Ô tô / điện tử",
    outcome:
      "Jig định tuyến bó dây, cắt / ép đầu và kiểm tra liên tục theo bản vẽ harness.",
    detail:
      "Giải pháp tự động hóa cho ngành dây điện: định vị bó dây, ép cos và kiểm soát lot.",
    image: "/images/solutions/solution-wire-harness.jpg",
    imageAlt: "Trạm gia công dây điện harness tự động",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "tu-dong-day-dien",
  },
  {
    id: "mold-cell",
    name: "Cell tự động hóa hỗ trợ đúc / khuôn",
    category: "tu-dong-duc",
    industry: "Đúc · Khuôn mẫu",
    outcome:
      "Robot gắp phôi / chi tiết nóng kết hợp jig phụ trợ — giảm thao tác thủ công gần vùng nhiệt độ cao.",
    detail:
      "Tự động hóa cell đúc: robot handling, tích hợp khuôn và băng tải phụ trợ an toàn hơn.",
    image: "/images/solutions/solution-mold.jpg",
    imageAlt: "Cell tự động hóa đúc khuôn với robot",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: "tu-dong-duc",
  },
  {
    id: "jig-fixture",
    name: "Chế tạo jig kẹp chi tiết CNC",
    category: "che-tao-jig",
    industry: "Đồ gá · Lắp ráp / kiểm tra",
    outcome:
      "Jig kẹp và định vị theo bản vẽ giúp cố định chi tiết ổn định, rút ngắn setup.",
    detail:
      "Thiết kế – gia công – lắp ráp đồ gá kẹp theo công đoạn lắp ráp hoặc kiểm tra.",
    image: "/images/projects/jig-fixture.jpg",
    imageAlt: "Jig kẹp kim loại chính xác trên bàn gia công",
    sourceUrl: "https://tbtech.com.vn/san-pham-jig/",
    quoteValue: "che-tao-jig",
  },
];

export const PROJECT_FILTERS: {
  id: "all" | ProjectCategory;
  label: string;
}[] = [
  { id: "all", label: "Tất cả" },
  { id: "gia-cong", label: "Gia công chính xác" },
  { id: "may-quan-mang", label: "Máy quấn màng" },
  { id: "bang-tai", label: "Băng tải" },
  { id: "palletizing-quan-mang", label: "Xếp pallet & quấn màng" },
  { id: "agv-amr", label: "AGV & AMR" },
  { id: "tu-dong-lap-rap", label: "Lắp ráp" },
  { id: "tu-dong-day-dien", label: "Dây điện" },
  { id: "tu-dong-duc", label: "Đúc" },
  { id: "che-tao-jig", label: "Chế tạo jig" },
];

export const CATEGORY_FILTER_LABEL: Record<ProjectCategory, string> = {
  "gia-cong": "Gia công chính xác",
  "may-quan-mang": "Máy quấn màng",
  "bang-tai": "Băng tải",
  "palletizing-quan-mang": "Xếp pallet & quấn màng",
  "agv-amr": "AGV & AMR",
  "tu-dong-lap-rap": "Lắp ráp",
  "tu-dong-day-dien": "Dây điện",
  "tu-dong-duc": "Đúc",
  "che-tao-jig": "Chế tạo jig",
};
