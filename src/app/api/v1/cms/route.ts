import { NextResponse } from "next/server";
import { requireApiKey } from "@/lib/api-auth";
import { getContent } from "@/lib/content/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApiKey(request, "cms:read");
  if (!auth.ok) return auth.response;

  try {
    const content = await getContent();
    return NextResponse.json({
      solutions: content.solutions.map((s) => ({
        id: s.id,
        titleVi: s.titleVi,
        titleEn: s.titleEn ?? null,
        pillarId: s.pillarId ?? null,
        industryIds: s.industryIds ?? [],
        capabilityIds: s.capabilityIds ?? [],
      })),
      capabilities: content.capabilities.map((c) => ({
        id: c.id,
        titleVi: c.titleVi,
        titleEn: c.titleEn ?? null,
      })),
      industries: content.industries.map((i) => ({
        id: i.id,
        titleVi: i.titleVi,
        titleEn: i.titleEn ?? null,
      })),
      projects: content.projects.map((p) => ({
        id: p.id,
        name: p.name,
        nameEn: p.nameEn ?? null,
        solutionIds: p.solutionIds ?? [],
        industryIds: p.industryIds ?? [],
        specs: p.specs ?? [],
        referencePrice: p.referencePrice ?? "",
        referencePriceEn: p.referencePriceEn ?? "",
      })),
      contacts: {
        email: content.contact?.email ?? null,
        phone: content.contact?.phoneDisplay ?? null,
        phoneTel: content.contact?.phoneTel ?? null,
        address: content.contact?.address ?? null,
        companyName: content.legal?.companyName ?? null,
      },
      updatedAt: content.updatedAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load CMS";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
