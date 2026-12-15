import { NextResponse } from "next/server";
import { getContent } from "@/lib/content/store";
import { pickLocalized } from "@/lib/content/localize";
import { enrichInquiryAfterCapture } from "@/lib/inquiries/pipeline";
import { createInquiry } from "@/lib/inquiries/store";

export const dynamic = "force-dynamic";

/**
 * RFQ / consultation intake.
 * Always persists the lead first, then optionally fires the admin-configured
 * outbound webhook (HMAC-signed) for Javis — never blocks the visitor.
 */

type InquiryBody = {
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  industry?: string;
  solution?: string;
  description?: string;
  lang?: string;
  industryId?: string;
  solutionId?: string;
  projectId?: string;
  project?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
  pageUrl?: string;
  page_url?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+0-9][0-9\s()./-]{6,22}$/;

export async function POST(request: Request) {
  let body: InquiryBody;
  try {
    body = (await request.json()) as InquiryBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = body.name?.trim() ?? "";
  const company = body.company?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  const industryRaw = body.industry?.trim() || body.industryId?.trim() || "";
  const solutionRaw = body.solution?.trim() || body.solutionId?.trim() || "";
  const description = body.description?.trim() ?? "";
  const projectId = body.projectId?.trim() || body.project?.trim() || "";

  if (!name || !company || !email || !phone || !solutionRaw) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json({ error: "Invalid phone" }, { status: 400 });
  }

  let industryId = body.industryId?.trim() || industryRaw || null;
  let industryLabel: string | null = null;
  let solutionId = body.solutionId?.trim() || solutionRaw || null;
  let solutionLabel: string | null = null;

  try {
    const content = await getContent();
    const lang = body.lang === "en" ? "en" : "vi";
    const industry = content.industries.find(
      (i) =>
        i.id === industryId ||
        i.titleVi === industryRaw ||
        i.titleEn === industryRaw,
    );
    if (industry) {
      industryId = industry.id;
      industryLabel = pickLocalized(industry, lang);
    } else if (industryRaw) {
      industryLabel = industryRaw;
    }
    const solution = content.solutions.find(
      (s) =>
        s.id === solutionId ||
        s.titleVi === solutionRaw ||
        s.titleEn === solutionRaw,
    );
    if (solution) {
      solutionId = solution.id;
      solutionLabel = pickLocalized(solution, lang);
    } else {
      const quote = content.quoteOptions.find((o) => o.value === solutionId);
      solutionLabel = quote
        ? lang === "en" && quote.labelEn
          ? quote.labelEn
          : quote.label
        : solutionRaw;
    }
  } catch {
    industryLabel = industryRaw || null;
    solutionLabel = solutionRaw;
  }

  const saved = await createInquiry({
    name,
    company,
    email,
    phone,
    industryId,
    industryLabel,
    solutionId,
    solutionLabel,
    projectId: projectId || null,
    message: description || null,
    lang: body.lang === "en" ? "en" : "vi",
    utmSource: body.utmSource?.trim() || body.utm_source?.trim() || null,
    utmMedium: body.utmMedium?.trim() || body.utm_medium?.trim() || null,
    utmCampaign: body.utmCampaign?.trim() || body.utm_campaign?.trim() || null,
    referrer: body.referrer?.trim() || null,
    pageUrl: body.pageUrl?.trim() || body.page_url?.trim() || null,
  });

  // Optional Javis webhook (async-safe; failures recorded in webhook_settings).
  await enrichInquiryAfterCapture(saved.id);

  return NextResponse.json({ ok: true, id: saved.id });
}
