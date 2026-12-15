export type Lang = "vi" | "en";

export const dictionary = {
  vi: {
    nav: {
      solutions: "Giải pháp",
      capabilities: "Năng lực",
      industries: "Ngành phục vụ",
      projects: "Dự án",
      process: "Quy trình",
      contact: "Liên hệ",
      cta: "Yêu cầu tư vấn",
      menu: "Menu",
      close: "Đóng",
    },
    hero: {
      // VI prefers live CMS headline/supporting; EN strings used when lang=en
      headline: "",
      supporting: "",
      primaryCta: "",
      secondaryCta: "",
      roleLine:
        "Giám đốc nhà máy: phạm vi & giao hàng rõ · Sản xuất: ổn định nhịp line · Kỹ thuật: khả thi cơ · điện · PLC trên hiện trường thực tế.",
      scopeStrip: [
        "Máy tự động chuyên dụng",
        "Robot & cell lắp ráp",
        "Băng tải · xử lý vật liệu",
        "Tích hợp hệ thống",
      ],
    },
    challenges: {
      index: "02",
      kicker: "Thách thức sản xuất",
      title: "Nút thắt FDI cần giải pháp tự động hóa đúng phạm\u00A0vi",
      lead:
        "Nhà máy FDI tại Việt Nam cần nâng công suất, ổn định chất lượng và giảm phụ thuộc lao động thủ công — nhưng không phải mọi dây chuyền đều phù hợp giải pháp “mẫu sẵn”.",
      items: [
        {
          title: "Biến động năng suất và phụ thuộc thao tác tay",
          body: "Chu kỳ sản xuất không ổn định khi phụ thuộc nhiều vào thao tác thủ công hoặc thiết bị rời rạc.",
        },
        {
          title: "Chi phí vận hành và tỷ lệ lỗi khó kiểm soát",
          body: "Thiếu chuẩn hóa quy trình cơ khí – điện – PLC khiến chi phí sửa chữa và scrap tăng theo thời gian.",
        },
        {
          title: "Khó mở rộng dây chuyền khi đơn hàng tăng",
          body: "Hệ thống không được thiết kế module khiến việc scale-up tốn thời gian và gián đoạn sản xuất.",
        },
        {
          title: "Tích hợp thiết bị mới vào nhà máy hiện hữu",
          body: "Retrofit đòi hỏi khảo sát hiện trường, đồng bộ PLC/HMI và nghiệm thu FAT/SAT chặt chẽ.",
        },
      ],
    },
    solutions: {
      index: "03",
      kicker: "Giải pháp tự động hóa",
      title: "Bốn trụ cột kỹ thuật cho dây chuyền thực tế",
      lead:
        "Chọn đúng hạng mục theo bài toán nhà máy: ổn định nhịp line, khả thi cơ·PLC, và phạm vi bàn giao rõ — ảnh/mô tả lấy từ CMS đang vận hành.",
      pillars: [
        { id: "machinery", label: "Máy tự động chuyên dụng" },
        { id: "robotics", label: "Robot công nghiệp" },
        { id: "conveyor", label: "Băng tải & xử lý vật liệu" },
        { id: "integration", label: "Tích hợp hệ thống" },
      ],
      all: "Tất cả",
      detail: "Xem chi tiết / báo giá",
      quote: "Tư vấn giải pháp này",
      close: "Đóng",
    },
    capabilities: {
      index: "04",
      kicker: "Năng lực kỹ thuật",
      title: "Chuỗi kỹ thuật end-to-end trong một đội ngũ",
      items: [
        { title: "Phân tích yêu cầu", body: "Khảo sát hiện trường — chu kỳ, layout, ergonomics và tiêu chí nghiệm thu cho Production & Engineering." },
        { title: "Thiết kế cơ khí", body: "Khung máy, jig/fixture, cơ cấu truyền động và chi tiết gia công chính xác." },
        { title: "Thiết kế điện", body: "Tủ điện, cảm biến, servo/inverter và sơ đồ đấu nối an toàn." },
        { title: "Lập trình PLC & HMI", body: "Logic điều khiển, giao diện vận hành và liên kết thiết bị ngoại vi." },
        { title: "Gia công & lắp ráp", body: "CNC in-house, lắp module và kiểm tra cơ khí trước khi tích hợp." },
        { title: "Lắp đặt & commissioning", body: "Lắp đặt tại nhà máy, chỉnh thông số và bàn giao vận hành ổn định." },
      ],
    },
    industries: {
      index: "05",
      kicker: "Ngành phục vụ",
      title: "Phục vụ nhà máy FDI và sản xuất chính xác tại Việt Nam",
      lead:
        "Phục vụ các ngành sản xuất FDI và cơ khí chính xác phổ biến tại Việt Nam — theo đúng năng lực kỹ thuật của Thạch Bích.",
      items: [
        "Điện tử & lắp ráp SMT",
        "Ô tô & linh kiện Tier-1",
        "Cơ khí chính xác & CNC",
        "Hàng tiêu dùng & đóng gói",
        "Nhựa & ép phun",
        "Thực phẩm & dược – đóng gói",
      ],
    },
    why: {
      index: "06",
      kicker: "Vì sao chọn Thạch Bích",
      title: "Khác biệt kỹ thuật có thể kiểm chứng",
      points: [
        {
          title: "Sở hữu cơ khí · điện · PLC trong một chuỗi",
          body: "Giảm điểm giao thoa nhà thầu phụ — một đầu mối chịu trách nhiệm từ thiết kế đến bàn giao.",
        },
        {
          title: "Kỹ sư hiện trường tại Việt Nam",
          body: "Trao đổi kỹ sư–kỹ sư cho khảo sát, lắp đặt và hỗ trợ sau commissioning.",
        },
        {
          title: "Retrofit dây chuyền hiện hữu hoặc line mới",
          body: "Thiết kế theo ràng buộc nhà máy thực tế, không ép khuôn giải pháp mẫu.",
        },
        {
          title: "Nghiệm thu FAT / SAT có cấu trúc",
          body: "Tiêu chí kiểm tra rõ ràng trước và sau khi đưa vào sản xuất — giảm rủi ro giao hàng.",
        },
      ],
    },
    projects: {
      index: "07",
      kicker: "Dự án tiêu biểu",
      title: "Case theo đúng các dòng giải pháp",
      lead:
        "Lọc theo hạng mục giải pháp — ảnh và video dự án lấy trực tiếp từ hệ thống quản trị nội dung. Quan tâm case nào, gửi tư vấn kèm ngữ cảnh ngay.",
      detail: "Xem chi tiết",
      watchVideo: "Xem video",
      quote: "Tư vấn giải pháp tương tự",
      close: "Đóng",
      empty: "Chưa có dự án trong nhóm này.",
      showAll: "Xem tất cả dự án",
      collapse: "Thu gọn",
      similarNotePrefix: "Quan tâm dự án tương tự",
      specsTitle: "Thông số kỹ thuật",
      referencePriceTitle: "Mức đầu tư tham khảo",
      referencePriceDisclaimer:
        "Chỉ mang tính tham khảo tùy cấu hình, vật liệu và khảo sát thực tế.",
    },
    process: {
      index: "08",
      kicker: "Quy trình kỹ thuật",
      title: "Từ khảo sát đến hỗ trợ vận hành",
      lead:
        "Quy trình minh bạch giúp Giám đốc nhà máy kiểm soát phạm vi giao hàng, Production theo dõi ổn định line, Engineering bám khả thi cơ·PLC.",
      steps: [
        { title: "Khảo sát & yêu cầu", body: "Hiện trường, chu kỳ, ràng buộc an toàn và phạm vi bàn giao." },
        { title: "Thiết kế cơ · điện", body: "Layout, BOM, sơ đồ điện và thông số truyền động." },
        { title: "Gia công & PLC/HMI", body: "Chế tạo, lắp module và lập trình điều khiển." },
        { title: "Factory Acceptance Test", body: "Chạy thử theo tiêu chí FAT trước khi xuất xưởng." },
        { title: "Lắp đặt & hỗ trợ", body: "Commissioning tại nhà máy và hỗ trợ vận hành ban đầu." },
      ],
    },
    trust: {
      kicker: "Tín hiệu kỹ thuật thật",
      title: "Những gì bạn có thể kiểm chứng trước khi gửi RFQ",
      items: [
        {
          title: "Xưởng ~1.300 m² in-house",
          body: "Gia công, lắp module và chạy thử trong cùng một cơ sở tại Hà Nội.",
        },
        {
          title: "Cơ · điện/PLC · CNC · commissioning",
          body: "Một chuỗi kỹ thuật chịu trách nhiệm — giảm rủi ro giao thoa nhiều nhà thầu.",
        },
        {
          title: "Trao đổi kỹ sư–kỹ sư",
          body: "Rà soát bản vẽ, chu kỳ và ràng buộc line trực tiếp với đội ngũ kỹ thuật.",
        },
        {
          title: "NDA / bảo mật bản vẽ",
          body: "Sẵn sàng thỏa thuận bảo mật trước khi nhận tài liệu nhà máy nhạy cảm.",
        },
      ],
    },
    ctaBand: {
      index: "09",
      title: "Sẵn sàng trao đổi phạm vi dự án của nhà máy bạn?",
      body: "Đội ngũ kỹ thuật Thạch Bích tiếp nhận yêu cầu, khảo sát thực tế và đề xuất phương án tối ưu cho dây chuyền nhà máy của bạn.",
      primary: "Đến form tư vấn kỹ thuật",
      hotline: "Gọi hotline",
      zalo: "Zalo Javis",
      email: "Email",
    },
    contact: {
      index: "10",
      kicker: "Liên hệ & RFQ",
      title: "Yêu cầu tư vấn kỹ thuật dự án",
      lead:
        "Chỉ cần thông tin đủ để kỹ sư tiếp nhận phạm vi. Chúng tôi xác nhận yêu cầu và thỏa thuận bảo mật bản vẽ trước khi đề xuất phương án.",
      channels: "Kênh trực tiếp",
      formTitle: "Form tư vấn / RFQ",
      requiredMark: "Bắt buộc",
      optionalMark: "Tuỳ chọn",
      fields: {
        name: "Họ và tên",
        company: "Tên công ty / Nhà máy",
        email: "Email công việc",
        phone: "Số điện thoại",
        industry: "Ngành sản xuất",
        solution: "Giải pháp cần tư vấn",
        description: "Mô tả yêu cầu dự án",
      },
      placeholders: {
        description:
          "Ví dụ: chu kỳ mục tiêu, layout hiện hữu, ràng buộc an toàn, bản vẽ cần NDA… (có thể bổ sung sau)",
      },
      afterTitle: "Sau khi gửi yêu cầu",
      afterSteps: [
        {
          title: "Tiếp nhận & NDA",
          body: "Xác nhận thông tin liên hệ và thỏa thuận bảo mật nếu có bản vẽ / tài liệu nhà máy.",
        },
        {
          title: "Trao đổi kỹ thuật / khảo sát",
          body: "Kỹ sư làm rõ chu kỳ, layout và phạm vi — khảo sát hiện trường khi cần.",
        },
        {
          title: "Đề xuất phương án & báo giá",
          body: "Gửi hướng giải pháp và báo giá theo đúng phạm vi đã thống nhất.",
        },
      ],
      confidentiality:
        "Bản vẽ và thông tin nhà máy được xử lý bảo mật. Sẵn sàng ký NDA trước khi nhận tài liệu chi tiết.",
      industries: [
        "Điện tử / SMT",
        "Ô tô / Tier-1",
        "Cơ khí chính xác",
        "Đóng gói / FMCG",
        "Nhựa / ép phun",
        "Thực phẩm / dược",
        "Khác",
      ],
      submit: "Gửi yêu cầu tư vấn kỹ thuật",
      submitting: "Đang gửi…",
      successTitle: "Đã nhận yêu cầu tư vấn",
      success:
        "Yêu cầu đã được tiếp nhận. Đội ngũ kỹ thuật sẽ liên hệ theo email/điện thoại bạn đã cung cấp để xác nhận phạm vi.",
      successUrgent: "Cần trao đổi gấp?",
      errorGeneric: "Không gửi được yêu cầu. Vui lòng thử lại hoặc gọi hotline.",
      validation: {
        required: "Vui lòng điền các trường bắt buộc (họ tên, công ty, email, điện thoại, giải pháp).",
        email: "Email công việc không hợp lệ — chấp nhận email công ty thông dụng.",
        phone: "Số điện thoại chưa hợp lệ — có thể dùng số máy bàn hoặc di động (+84 / 0…).",
      },
      contextBadge: "Đã chọn theo ngữ cảnh trang",
    },
    footer: {
      tagline: "Smart Solutions. Done Right.",
      rights: "Công ty TNHH Thạch Bích (TBTech). Bản xem thử marketing — không phải site chính thức tbtech.com.vn.",
      language: "Ngôn ngữ",
    },
  },
  en: {
    nav: {
      solutions: "Solutions",
      capabilities: "Capabilities",
      industries: "Industries",
      projects: "Projects",
      process: "Process",
      contact: "Contact",
      cta: "Request a Consultation",
      menu: "Menu",
      close: "Close",
    },
    hero: {
      headline: "ENGINEERING SMARTER AUTOMATION FOR MODERN MANUFACTURING",
      supporting:
        "Scope automation that improves line efficiency, controls operating cost, and keeps manufacturing processes reliable — designed around your plant constraints, not a catalog cell.",
      primaryCta: "REQUEST A CONSULTATION",
      secondaryCta: "EXPLORE OUR SOLUTIONS",
      roleLine:
        "Plant directors: clear scope & delivery ownership · Production: line stability & ergonomics · Engineering: mechanical / PLC / integration feasibility on the real floor.",
      scopeStrip: [
        "Custom automation machinery",
        "Industrial robotics cells",
        "Conveyor & material handling",
        "System integration",
      ],
    },
    challenges: {
      index: "02",
      kicker: "Manufacturing challenges",
      title: "FDI production bottlenecks that demand precise automation scope",
      lead:
        "Vietnam-based FDI plants need higher throughput, stable quality, and less manual dependency — without forcing a one-size-fits-all cell onto a constrained line.",
      items: [
        {
          title: "Unstable throughput tied to manual operations",
          body: "Cycle time drifts when critical steps still rely on handwork or loosely coupled stations.",
        },
        {
          title: "Operating cost and defect rates hard to control",
          body: "Fragmented mechanical–electrical–PLC ownership drives scrap, downtime, and rework.",
        },
        {
          title: "Expansion blocked by non-modular lines",
          body: "Scaling capacity becomes slow and disruptive when equipment was never designed as modules.",
        },
        {
          title: "Integrating new assets into brownfield plants",
          body: "Retrofits require on-site survey, PLC/HMI alignment, and disciplined FAT/SAT acceptance.",
        },
      ],
    },
    solutions: {
      index: "03",
      kicker: "Automation solutions",
      title: "Four engineering pillars for real factory lines",
      lead:
        "Pick the line problem you need to solve — cycle stability, mechanical/PLC feasibility, and clear handover scope. Photography and copy come from the live CMS.",
      pillars: [
        { id: "machinery", label: "Custom Automation Machinery" },
        { id: "robotics", label: "Industrial Robotics" },
        { id: "conveyor", label: "Conveyor & Material Handling" },
        { id: "integration", label: "Automation System Integration" },
      ],
      all: "All",
      detail: "View details / RFQ",
      quote: "Consult on this solution",
      close: "Close",
    },
    capabilities: {
      index: "04",
      kicker: "Engineering capabilities",
      title: "End-to-end technical ownership in one team",
      items: [
        { title: "Requirement Analysis", body: "Site survey — cycle targets, layout, ergonomics, and acceptance criteria for Production & Engineering." },
        { title: "Mechanical Engineering", body: "Frames, jig/fixture design, drive mechanisms, and precision parts." },
        { title: "Electrical Engineering", body: "Panels, sensing, motion drives, and safe interconnection design." },
        { title: "PLC & HMI Programming", body: "Control logic, operator interfaces, and peripheral device linking." },
        { title: "Manufacturing & Assembly", body: "In-house CNC, module assembly, and pre-integration checks." },
        { title: "Installation & Commissioning", body: "On-site install, parameter tuning, and stable production handover." },
      ],
    },
    industries: {
      index: "05",
      kicker: "Industries served",
      title: "Built for Vietnam FDI and precision manufacturing sectors",
      lead:
        "Coverage mirrors the manufacturing sectors we engineer for across Vietnam FDI and precision plants.",
      items: [
        "Electronics & SMT Assembly",
        "Automotive & Tier-1 Components",
        "Precision Mechanical & CNC",
        "Consumer Goods & Packaging",
        "Plastics & Injection Molding",
        "Food & Pharma Packaging",
      ],
    },
    why: {
      index: "06",
      kicker: "Why choose TBTech",
      title: "Verifiable engineering differentiators",
      points: [
        {
          title: "Mechanical · electrical · PLC ownership",
          body: "One accountable chain from design through handover — fewer multi-vendor interface gaps.",
        },
        {
          title: "Vietnam on-site engineering dialogue",
          body: "Engineer-to-engineer survey, installation, and post-commissioning support inside the plant.",
        },
        {
          title: "Tailored retrofits and new lines",
          body: "Scoped to real factory constraints instead of forcing catalog cells.",
        },
        {
          title: "Structured FAT / SAT commissioning",
          body: "Clear acceptance criteria before and after production release — lower delivery risk.",
        },
      ],
    },
    projects: {
      index: "07",
      kicker: "Featured projects",
      title: "Case studies by solution line",
      lead:
        "Filter by solution line — photography and videos come from the live project library. Interested in a case? Jump to consultation with context pre-filled.",
      detail: "View details",
      watchVideo: "Watch Video",
      quote: "Consult on a similar scope",
      close: "Close",
      empty: "No projects in this category yet.",
      showAll: "View all projects",
      collapse: "Show less",
      similarNotePrefix: "Interested in a similar project",
      specsTitle: "Technical Specifications",
      referencePriceTitle: "Indicative Budget Range",
      referencePriceDisclaimer:
        "Indicative range only. Final quotation depends on drawings, specs, and site survey.",
    },
    process: {
      index: "08",
      kicker: "Engineering process",
      title: "From site survey to operating support",
      lead:
        "A transparent chain so plant directors track delivery scope, production tracks line stability, and engineering validates mechanical/PLC feasibility.",
      steps: [
        { title: "Site Survey & Requirements", body: "Plant constraints, cycle targets, safety, and handover scope." },
        { title: "Mechanical & Electrical Design", body: "Layout, BOM, electrical schematics, and motion specs." },
        { title: "Fabrication & PLC/HMI Integration", body: "Build modules, assemble, and program controls." },
        { title: "Factory Acceptance Test", body: "Run FAT criteria before shipment from the workshop." },
        { title: "Installation, Commissioning & Support", body: "On-site install, tuning, and early production support." },
      ],
    },
    trust: {
      kicker: "Real engineering trust signals",
      title: "What you can verify before sending an RFQ",
      items: [
        {
          title: "~1,300 m² in-house workshop",
          body: "Fabrication, module assembly, and trial runs under one roof in Hanoi.",
        },
        {
          title: "Mechanical · electrical/PLC · CNC · commissioning",
          body: "One accountable engineering chain — fewer multi-vendor handoff risks.",
        },
        {
          title: "Engineer-to-engineer review",
          body: "Direct review of drawings, cycle targets, and line constraints with our technical team.",
        },
        {
          title: "NDA / drawing confidentiality",
          body: "Ready to execute confidentiality terms before receiving sensitive plant documents.",
        },
      ],
    },
    ctaBand: {
      index: "09",
      title: "Ready to discuss your plant’s automation scope?",
      body: "Our engineering team reviews your drawings, line constraints, and cycle-time targets to propose a practical automation scope.",
      primary: "Go to technical consultation form",
      hotline: "Call hotline",
      zalo: "Zalo Javis",
      email: "Email",
    },
    contact: {
      index: "10",
      kicker: "Contact & RFQ",
      title: "Request a technical consultation",
      lead:
        "Share just enough for an engineer to understand scope. We confirm contact details and drawing confidentiality before proposing a solution path.",
      channels: "Direct channels",
      formTitle: "Consultation / RFQ form",
      requiredMark: "Required",
      optionalMark: "Optional",
      fields: {
        name: "Full Name",
        company: "Company / Plant Name",
        email: "Business Email",
        phone: "Phone Number",
        industry: "Industry",
        solution: "Required Solution",
        description: "Project Description",
      },
      placeholders: {
        description:
          "e.g. target cycle time, brownfield layout, safety constraints, drawings under NDA… (you can add detail later)",
      },
      afterTitle: "What happens after you submit",
      afterSteps: [
        {
          title: "Intake & NDA",
          body: "We confirm contact details and confidentiality terms if plant drawings are involved.",
        },
        {
          title: "Technical discussion / site survey",
          body: "Engineers clarify cycle, layout, and scope — with an on-site survey when needed.",
        },
        {
          title: "Proposal & quotation",
          body: "You receive a scoped solution path and quotation aligned to the agreed boundary.",
        },
      ],
      confidentiality:
        "Plant drawings and documents are handled confidentially. We are ready to sign an NDA before receiving detailed files.",
      industries: [
        "Electronics / SMT",
        "Automotive / Tier-1",
        "Precision machining",
        "Packaging / FMCG",
        "Plastics / injection",
        "Food / pharma",
        "Other",
      ],
      submit: "Submit technical consultation request",
      submitting: "Submitting…",
      successTitle: "Consultation request received",
      success:
        "Your request is in. Our engineering team will follow up via the email/phone you provided to confirm scope.",
      successUrgent: "Need to talk urgently?",
      errorGeneric: "Could not submit the request. Please try again or call the hotline.",
      validation: {
        required: "Please complete required fields (name, company, email, phone, solution).",
        email: "Enter a valid business email.",
        phone: "Enter a valid phone — mobile or landline (+84 / 0… accepted).",
      },
      contextBadge: "Pre-filled from page context",
    },
    footer: {
      tagline: "Smart Solutions. Done Right.",
      rights: "Thach Bich Co., Ltd (TBTech). Marketing preview — not the live tbtech.com.vn site.",
      language: "Language",
    },
  },
} as const;

export type Dictionary = (typeof dictionary)[Lang];
