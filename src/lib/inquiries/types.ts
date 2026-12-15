export type FunnelStage =
  | "new"
  | "analyzed"
  | "contacted"
  | "site_survey"
  | "quoted"
  | "won"
  | "lost";

export type JavisStatus = "pending" | "done" | "skipped" | "failed";
export type SystemeStatus = "pending" | "synced" | "skipped" | "failed";
export type JavisPriority = "high" | "medium" | "low";
export type InquiryLang = "vi" | "en";

export type Inquiry = {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  industryId: string | null;
  industryLabel: string | null;
  solutionId: string | null;
  solutionLabel: string | null;
  projectId: string | null;
  message: string | null;
  lang: InquiryLang;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrer: string | null;
  pageUrl: string | null;
  funnelStage: FunnelStage;
  notes: string | null;
  javisStatus: JavisStatus;
  javisSummary: string | null;
  javisPriority: JavisPriority | null;
  javisSuggestedSolutions: string[];
  javisSurveyQuestions: string[];
  javisRaw: unknown | null;
  javisError: string | null;
  systemeStatus: SystemeStatus;
  systemeContactId: string | null;
  systemeTags: string[];
  systemeError: string | null;
};

export type CreateInquiryInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  industryId?: string | null;
  industryLabel?: string | null;
  solutionId?: string | null;
  solutionLabel?: string | null;
  projectId?: string | null;
  message?: string | null;
  lang?: InquiryLang;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referrer?: string | null;
  pageUrl?: string | null;
};

export type InquiryPatch = {
  funnelStage?: FunnelStage;
  notes?: string | null;
  javisStatus?: JavisStatus;
  javisSummary?: string | null;
  javisPriority?: JavisPriority | null;
  javisSuggestedSolutions?: string[];
  javisSurveyQuestions?: string[];
  javisRaw?: unknown | null;
  javisError?: string | null;
  systemeStatus?: SystemeStatus;
  systemeContactId?: string | null;
  systemeTags?: string[];
  systemeError?: string | null;
};

export const FUNNEL_STAGES: FunnelStage[] = [
  "new",
  "analyzed",
  "contacted",
  "site_survey",
  "quoted",
  "won",
  "lost",
];

export const FUNNEL_STAGE_LABELS: Record<FunnelStage, string> = {
  new: "Mới",
  analyzed: "Đã phân tích",
  contacted: "Đã liên hệ",
  site_survey: "Khảo sát",
  quoted: "Đã báo giá",
  won: "Thắng",
  lost: "Mất",
};
