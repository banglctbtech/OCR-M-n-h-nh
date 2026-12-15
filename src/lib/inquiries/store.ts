import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { hasDatabase, sql } from "@/lib/db";
import type {
  CreateInquiryInput,
  FunnelStage,
  Inquiry,
  InquiryPatch,
  JavisPriority,
  JavisStatus,
  SystemeStatus,
} from "@/lib/inquiries/types";
import { FUNNEL_STAGES } from "@/lib/inquiries/types";

const DATA_DIR = path.join(process.cwd(), "data");
/** Override for QA isolation (temp file); default data/inquiries.json. */
const FILE_PATH =
  process.env.INQUIRIES_DATA_PATH?.trim() ||
  path.join(DATA_DIR, "inquiries.json");

type FileStore = { inquiries: Inquiry[] };

type InquiryRow = {
  id: string;
  created_at: Date | string;
  updated_at: Date | string;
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
  funnel_stage: string;
  notes: string | null;
  javis_status: string;
  javis_summary: string | null;
  javis_priority: string | null;
  javis_suggested_solutions: unknown;
  javis_survey_questions: unknown;
  javis_raw: unknown;
  javis_error: string | null;
  systeme_status: string;
  systeme_contact_id: string | null;
  systeme_tags: unknown;
  systeme_error: string | null;
};

function asIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);
}

function rowToInquiry(row: InquiryRow): Inquiry {
  return {
    id: row.id,
    createdAt: asIso(row.created_at),
    updatedAt: asIso(row.updated_at),
    name: row.name,
    company: row.company,
    email: row.email,
    phone: row.phone,
    industryId: row.industry_id,
    industryLabel: row.industry_label,
    solutionId: row.solution_id,
    solutionLabel: row.solution_label,
    projectId: row.project_id,
    message: row.message,
    lang: row.lang === "en" ? "en" : "vi",
    utmSource: row.utm_source,
    utmMedium: row.utm_medium,
    utmCampaign: row.utm_campaign,
    referrer: row.referrer,
    pageUrl: row.page_url,
    funnelStage: (FUNNEL_STAGES.includes(row.funnel_stage as FunnelStage)
      ? row.funnel_stage
      : "new") as FunnelStage,
    notes: row.notes,
    javisStatus: row.javis_status as JavisStatus,
    javisSummary: row.javis_summary,
    javisPriority: (row.javis_priority as JavisPriority | null) ?? null,
    javisSuggestedSolutions: asStringArray(row.javis_suggested_solutions),
    javisSurveyQuestions: asStringArray(row.javis_survey_questions),
    javisRaw: row.javis_raw ?? null,
    javisError: row.javis_error,
    systemeStatus: row.systeme_status as SystemeStatus,
    systemeContactId: row.systeme_contact_id,
    systemeTags: asStringArray(row.systeme_tags),
    systemeError: row.systeme_error,
  };
}

async function readFileStore(): Promise<FileStore> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as FileStore;
    return { inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [] };
  } catch {
    return { inquiries: [] };
  }
}

async function writeFileStore(store: FileStore) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function buildInquiry(input: CreateInquiryInput): Inquiry {
  const now = new Date().toISOString();
  return {
    id: `inq_${randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    name: input.name.trim(),
    company: input.company.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    industryId: input.industryId?.trim() || null,
    industryLabel: input.industryLabel?.trim() || null,
    solutionId: input.solutionId?.trim() || null,
    solutionLabel: input.solutionLabel?.trim() || null,
    projectId: input.projectId?.trim() || null,
    message: input.message?.trim() || null,
    lang: input.lang === "en" ? "en" : "vi",
    utmSource: input.utmSource?.trim() || null,
    utmMedium: input.utmMedium?.trim() || null,
    utmCampaign: input.utmCampaign?.trim() || null,
    referrer: input.referrer?.trim() || null,
    pageUrl: input.pageUrl?.trim() || null,
    funnelStage: "new",
    notes: null,
    javisStatus: "pending",
    javisSummary: null,
    javisPriority: null,
    javisSuggestedSolutions: [],
    javisSurveyQuestions: [],
    javisRaw: null,
    javisError: null,
    systemeStatus: "pending",
    systemeContactId: null,
    systemeTags: [],
    systemeError: null,
  };
}

export async function createInquiry(
  input: CreateInquiryInput,
): Promise<Inquiry> {
  const inquiry = buildInquiry(input);

  if (!hasDatabase()) {
    const store = await readFileStore();
    store.inquiries.unshift(inquiry);
    await writeFileStore(store);
    return inquiry;
  }

  await sql(
    `insert into inquiries (
      id, created_at, updated_at, name, company, email, phone,
      industry_id, industry_label, solution_id, solution_label, project_id,
      message, lang, utm_source, utm_medium, utm_campaign, referrer, page_url,
      funnel_stage, notes, javis_status, javis_summary, javis_priority,
      javis_suggested_solutions, javis_survey_questions, javis_raw, javis_error,
      systeme_status, systeme_contact_id, systeme_tags, systeme_error
    ) values (
      $1, $2::timestamptz, $3::timestamptz, $4, $5, $6, $7,
      $8, $9, $10, $11, $12,
      $13, $14, $15, $16, $17, $18, $19,
      $20, $21, $22, $23, $24,
      $25::jsonb, $26::jsonb, $27::jsonb, $28,
      $29, $30, $31::jsonb, $32
    )`,
    [
      inquiry.id,
      inquiry.createdAt,
      inquiry.updatedAt,
      inquiry.name,
      inquiry.company,
      inquiry.email,
      inquiry.phone,
      inquiry.industryId,
      inquiry.industryLabel,
      inquiry.solutionId,
      inquiry.solutionLabel,
      inquiry.projectId,
      inquiry.message,
      inquiry.lang,
      inquiry.utmSource,
      inquiry.utmMedium,
      inquiry.utmCampaign,
      inquiry.referrer,
      inquiry.pageUrl,
      inquiry.funnelStage,
      inquiry.notes,
      inquiry.javisStatus,
      inquiry.javisSummary,
      inquiry.javisPriority,
      JSON.stringify(inquiry.javisSuggestedSolutions),
      JSON.stringify(inquiry.javisSurveyQuestions),
      inquiry.javisRaw ? JSON.stringify(inquiry.javisRaw) : null,
      inquiry.javisError,
      inquiry.systemeStatus,
      inquiry.systemeContactId,
      JSON.stringify(inquiry.systemeTags),
      inquiry.systemeError,
    ],
  );

  return inquiry;
}

export async function getInquiryById(id: string): Promise<Inquiry | null> {
  if (!hasDatabase()) {
    const store = await readFileStore();
    return store.inquiries.find((i) => i.id === id) ?? null;
  }
  const rows = await sql<InquiryRow>(
    "select * from inquiries where id = $1 limit 1",
    [id],
  );
  return rows[0] ? rowToInquiry(rows[0]) : null;
}

export async function listInquiries(opts?: {
  stage?: FunnelStage | "all";
  javisStatus?: JavisStatus | "all";
  since?: string | null;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<Inquiry[]> {
  const stage = opts?.stage && opts.stage !== "all" ? opts.stage : null;
  const javisStatus =
    opts?.javisStatus && opts.javisStatus !== "all" ? opts.javisStatus : null;
  const since = opts?.since?.trim() || null;
  const q = opts?.q?.trim().toLowerCase() ?? "";
  const limit = Math.min(Math.max(opts?.limit ?? 200, 1), 500);
  const offset = Math.max(opts?.offset ?? 0, 0);

  if (!hasDatabase()) {
    let items = (await readFileStore()).inquiries;
    if (stage) items = items.filter((i) => i.funnelStage === stage);
    if (javisStatus) items = items.filter((i) => i.javisStatus === javisStatus);
    if (since) {
      const t = new Date(since).getTime();
      if (!Number.isNaN(t)) {
        items = items.filter((i) => new Date(i.createdAt).getTime() >= t);
      }
    }
    if (q) {
      items = items.filter((i) =>
        [
          i.name,
          i.company,
          i.email,
          i.phone,
          i.solutionLabel,
          i.industryLabel,
          i.message,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return items
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(offset, offset + limit);
  }

  const params: unknown[] = [];
  const where: string[] = [];
  if (stage) {
    params.push(stage);
    where.push(`funnel_stage = $${params.length}`);
  }
  if (javisStatus) {
    params.push(javisStatus);
    where.push(`javis_status = $${params.length}`);
  }
  if (since) {
    params.push(since);
    where.push(`created_at >= $${params.length}::timestamptz`);
  }
  if (q) {
    params.push(`%${q}%`);
    const i = params.length;
    where.push(
      `(lower(name) like $${i} or lower(company) like $${i} or lower(email) like $${i} or lower(coalesce(solution_label,'')) like $${i} or lower(coalesce(industry_label,'')) like $${i} or lower(coalesce(message,'')) like $${i})`,
    );
  }
  params.push(limit);
  params.push(offset);
  const sqlText = `select * from inquiries ${
    where.length ? `where ${where.join(" and ")}` : ""
  } order by created_at desc limit $${params.length - 1} offset $${params.length}`;
  const rows = await sql<InquiryRow>(sqlText, params);
  return rows.map(rowToInquiry);
}

export async function countInquiriesByStage(): Promise<
  Record<FunnelStage, number>
> {
  const counts = Object.fromEntries(
    FUNNEL_STAGES.map((s) => [s, 0]),
  ) as Record<FunnelStage, number>;

  if (!hasDatabase()) {
    for (const item of (await readFileStore()).inquiries) {
      counts[item.funnelStage] = (counts[item.funnelStage] ?? 0) + 1;
    }
    return counts;
  }

  const rows = await sql<{ funnel_stage: FunnelStage; n: string }>(
    `select funnel_stage, count(*)::text as n from inquiries group by funnel_stage`,
  );
  for (const row of rows) {
    if (FUNNEL_STAGES.includes(row.funnel_stage)) {
      counts[row.funnel_stage] = Number(row.n) || 0;
    }
  }
  return counts;
}

export async function updateInquiry(
  id: string,
  patch: InquiryPatch,
): Promise<Inquiry | null> {
  const existing = await getInquiryById(id);
  if (!existing) return null;

  const next: Inquiry = {
    ...existing,
    ...("funnelStage" in patch && patch.funnelStage
      ? { funnelStage: patch.funnelStage }
      : {}),
    ...("notes" in patch ? { notes: patch.notes ?? null } : {}),
    ...("javisStatus" in patch && patch.javisStatus
      ? { javisStatus: patch.javisStatus }
      : {}),
    ...("javisSummary" in patch
      ? { javisSummary: patch.javisSummary ?? null }
      : {}),
    ...("javisPriority" in patch
      ? { javisPriority: patch.javisPriority ?? null }
      : {}),
    ...("javisSuggestedSolutions" in patch
      ? {
          javisSuggestedSolutions: patch.javisSuggestedSolutions ?? [],
        }
      : {}),
    ...("javisSurveyQuestions" in patch
      ? { javisSurveyQuestions: patch.javisSurveyQuestions ?? [] }
      : {}),
    ...("javisRaw" in patch ? { javisRaw: patch.javisRaw ?? null } : {}),
    ...("javisError" in patch ? { javisError: patch.javisError ?? null } : {}),
    ...("systemeStatus" in patch && patch.systemeStatus
      ? { systemeStatus: patch.systemeStatus }
      : {}),
    ...("systemeContactId" in patch
      ? { systemeContactId: patch.systemeContactId ?? null }
      : {}),
    ...("systemeTags" in patch
      ? { systemeTags: patch.systemeTags ?? [] }
      : {}),
    ...("systemeError" in patch
      ? { systemeError: patch.systemeError ?? null }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  if (!hasDatabase()) {
    const store = await readFileStore();
    const idx = store.inquiries.findIndex((i) => i.id === id);
    if (idx < 0) return null;
    store.inquiries[idx] = next;
    await writeFileStore(store);
    return next;
  }

  await sql(
    `update inquiries set
      updated_at = $2::timestamptz,
      funnel_stage = $3,
      notes = $4,
      javis_status = $5,
      javis_summary = $6,
      javis_priority = $7,
      javis_suggested_solutions = $8::jsonb,
      javis_survey_questions = $9::jsonb,
      javis_raw = $10::jsonb,
      javis_error = $11,
      systeme_status = $12,
      systeme_contact_id = $13,
      systeme_tags = $14::jsonb,
      systeme_error = $15
    where id = $1`,
    [
      next.id,
      next.updatedAt,
      next.funnelStage,
      next.notes,
      next.javisStatus,
      next.javisSummary,
      next.javisPriority,
      JSON.stringify(next.javisSuggestedSolutions),
      JSON.stringify(next.javisSurveyQuestions),
      next.javisRaw ? JSON.stringify(next.javisRaw) : null,
      next.javisError,
      next.systemeStatus,
      next.systemeContactId,
      JSON.stringify(next.systemeTags),
      next.systemeError,
    ],
  );

  return next;
}

export async function deleteInquiry(id: string): Promise<boolean> {
  if (!hasDatabase()) {
    const store = await readFileStore();
    const next = store.inquiries.filter((i) => i.id !== id);
    if (next.length === store.inquiries.length) return false;
    await writeFileStore({ inquiries: next });
    return true;
  }
  const rows = await sql<{ id: string }>(
    "delete from inquiries where id = $1 returning id",
    [id],
  );
  return rows.length > 0;
}
