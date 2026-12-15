import type {
  FunnelStage,
  Inquiry,
  InquiryPatch,
  JavisPriority,
  JavisStatus,
  SystemeStatus,
} from "@/lib/inquiries/types";
import { FUNNEL_STAGES } from "@/lib/inquiries/types";

/** External REST shape for Javis (snake_case + ai_* aliases). */
export type ApiLead = {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  industry_id: string | null;
  industry_label: string | null;
  solution_id: string | null;
  solution_label: string | null;
  project_id: string | null;
  message: string | null;
  lang: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer: string | null;
  page_url: string | null;
  funnel_stage: FunnelStage;
  notes: string | null;
  javis_status: JavisStatus;
  ai_summary: string | null;
  ai_priority: JavisPriority | null;
  ai_suggested_solutions: string[];
  ai_survey_questions: string[];
  ai_raw: unknown | null;
  javis_error: string | null;
  systeme_status: SystemeStatus;
  systeme_contact_id: string | null;
  systeme_tags: string[];
  systeme_error: string | null;
};

export function inquiryToApiLead(inquiry: Inquiry): ApiLead {
  return {
    id: inquiry.id,
    created_at: inquiry.createdAt,
    updated_at: inquiry.updatedAt,
    name: inquiry.name,
    company: inquiry.company,
    email: inquiry.email,
    phone: inquiry.phone,
    industry_id: inquiry.industryId,
    industry_label: inquiry.industryLabel,
    solution_id: inquiry.solutionId,
    solution_label: inquiry.solutionLabel,
    project_id: inquiry.projectId,
    message: inquiry.message,
    lang: inquiry.lang,
    utm_source: inquiry.utmSource,
    utm_medium: inquiry.utmMedium,
    utm_campaign: inquiry.utmCampaign,
    referrer: inquiry.referrer,
    page_url: inquiry.pageUrl,
    funnel_stage: inquiry.funnelStage,
    notes: inquiry.notes,
    javis_status: inquiry.javisStatus,
    ai_summary: inquiry.javisSummary,
    ai_priority: inquiry.javisPriority,
    ai_suggested_solutions: inquiry.javisSuggestedSolutions,
    ai_survey_questions: inquiry.javisSurveyQuestions,
    ai_raw: inquiry.javisRaw,
    javis_error: inquiry.javisError,
    systeme_status: inquiry.systemeStatus,
    systeme_contact_id: inquiry.systemeContactId,
    systeme_tags: inquiry.systemeTags,
    systeme_error: inquiry.systemeError,
  };
}

function asStringArray(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean)
    .slice(0, 40);
}

/** Map Javis PATCH body (snake_case / ai_*) → InquiryPatch. */
export function apiLeadPatchToInquiry(body: Record<string, unknown>): InquiryPatch {
  const patch: InquiryPatch = {};

  const stage = body.funnel_stage ?? body.funnelStage;
  if (typeof stage === "string" && FUNNEL_STAGES.includes(stage as FunnelStage)) {
    patch.funnelStage = stage as FunnelStage;
  }

  if ("notes" in body) {
    patch.notes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 4000) || null : null;
  }

  const javisStatus = body.javis_status ?? body.javisStatus;
  if (
    javisStatus === "pending" ||
    javisStatus === "done" ||
    javisStatus === "skipped" ||
    javisStatus === "failed"
  ) {
    patch.javisStatus = javisStatus;
  }

  if ("ai_summary" in body || "javis_summary" in body || "javisSummary" in body) {
    const v = body.ai_summary ?? body.javis_summary ?? body.javisSummary;
    patch.javisSummary =
      typeof v === "string" ? v.trim().slice(0, 4000) || null : null;
  }

  if ("ai_priority" in body || "javis_priority" in body || "javisPriority" in body) {
    const v = body.ai_priority ?? body.javis_priority ?? body.javisPriority;
    patch.javisPriority =
      v === "high" || v === "medium" || v === "low" ? v : null;
  }

  if (
    "ai_suggested_solutions" in body ||
    "javis_suggested_solutions" in body ||
    "javisSuggestedSolutions" in body
  ) {
    patch.javisSuggestedSolutions = asStringArray(
      body.ai_suggested_solutions ??
        body.javis_suggested_solutions ??
        body.javisSuggestedSolutions,
    );
  }

  if (
    "ai_survey_questions" in body ||
    "javis_survey_questions" in body ||
    "javisSurveyQuestions" in body
  ) {
    patch.javisSurveyQuestions = asStringArray(
      body.ai_survey_questions ??
        body.javis_survey_questions ??
        body.javisSurveyQuestions,
    );
  }

  if ("ai_raw" in body || "javis_raw" in body || "javisRaw" in body) {
    patch.javisRaw = body.ai_raw ?? body.javis_raw ?? body.javisRaw ?? null;
  }

  if ("javis_error" in body || "javisError" in body) {
    const v = body.javis_error ?? body.javisError;
    patch.javisError =
      typeof v === "string" ? v.trim().slice(0, 400) || null : null;
  }

  const systemeStatus = body.systeme_status ?? body.systemeStatus;
  if (
    systemeStatus === "pending" ||
    systemeStatus === "synced" ||
    systemeStatus === "skipped" ||
    systemeStatus === "failed"
  ) {
    patch.systemeStatus = systemeStatus;
  }

  if ("systeme_contact_id" in body || "systemeContactId" in body) {
    const v = body.systeme_contact_id ?? body.systemeContactId;
    patch.systemeContactId =
      typeof v === "string" || typeof v === "number"
        ? String(v).trim() || null
        : null;
  }

  if ("systeme_tags" in body || "systemeTags" in body) {
    patch.systemeTags = asStringArray(body.systeme_tags ?? body.systemeTags);
  }

  if ("systeme_error" in body || "systemeError" in body) {
    const v = body.systeme_error ?? body.systemeError;
    patch.systemeError =
      typeof v === "string" ? v.trim().slice(0, 400) || null : null;
  }

  return patch;
}
