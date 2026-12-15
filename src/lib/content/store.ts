import { promises as fs } from "fs";
import path from "path";
import { buildDefaultContent } from "@/lib/content/defaults";
import { normalizeSiteContent } from "@/lib/content/normalize";
import type { SiteContent } from "@/lib/content/types";
import { hasDatabase, sql } from "@/lib/db";

const DATA_DIR = path.join(process.cwd(), "data");
const CONTENT_PATH = path.join(DATA_DIR, "content.json");

function mergeWithDefaults(parsed: Partial<SiteContent>): SiteContent {
  const defaults = buildDefaultContent();
  const merged = {
    ...defaults,
    ...parsed,
    hero: { ...defaults.hero, ...parsed.hero },
    about: { ...defaults.about, ...parsed.about },
    contact: { ...defaults.contact, ...parsed.contact },
    legal: { ...defaults.legal, ...parsed.legal },
    solutions: parsed.solutions?.length ? parsed.solutions : defaults.solutions,
    projects: parsed.projects?.length ? parsed.projects : defaults.projects,
    capabilities: parsed.capabilities?.length
      ? parsed.capabilities
      : defaults.capabilities,
    industries: parsed.industries?.length
      ? parsed.industries
      : defaults.industries,
    projectFilters: parsed.projectFilters?.length
      ? parsed.projectFilters
      : defaults.projectFilters,
    quoteOptions: parsed.quoteOptions?.length
      ? parsed.quoteOptions
      : defaults.quoteOptions,
    quoteIntro: parsed.quoteIntro ?? defaults.quoteIntro,
  };
  return normalizeSiteContent(merged);
}

async function ensureFileStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(CONTENT_PATH);
  } catch {
    const seed = buildDefaultContent();
    await fs.writeFile(CONTENT_PATH, JSON.stringify(seed, null, 2), "utf8");
  }
}

async function readFileContent(): Promise<SiteContent> {
  await ensureFileStore();
  const raw = await fs.readFile(CONTENT_PATH, "utf8");
  try {
    return mergeWithDefaults(JSON.parse(raw) as Partial<SiteContent>);
  } catch {
    return buildDefaultContent();
  }
}

async function readDbContent(): Promise<SiteContent | null> {
  const rows = await sql<{ payload: SiteContent }>(
    "select payload from site_content where id = 1",
  );
  const payload = rows[0]?.payload;
  if (!payload) return null;
  return mergeWithDefaults(payload);
}

async function writeDbContent(content: SiteContent) {
  await sql(
    `insert into site_content (id, payload, updated_at)
     values (1, $1::jsonb, now())
     on conflict (id) do update
       set payload = excluded.payload,
           updated_at = now()`,
    [JSON.stringify(content)],
  );
}

export async function getContent(): Promise<SiteContent> {
  if (hasDatabase()) {
    const existing = await readDbContent();
    if (existing) return existing;
    // First boot on hosted DB: seed from bundled file / defaults
    const seed = await readFileContent().catch(() => buildDefaultContent());
    await writeDbContent(seed);
    return seed;
  }
  return readFileContent();
}

export async function saveContent(content: SiteContent): Promise<SiteContent> {
  const normalized = normalizeSiteContent(content);
  const next: SiteContent = {
    ...normalized,
    version: (content.version ?? 1) + 1,
    updatedAt: new Date().toISOString(),
  };

  if (hasDatabase()) {
    await writeDbContent(next);
    return next;
  }

  try {
    await ensureFileStore();
    await fs.writeFile(CONTENT_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: string }).code)
        : "";
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        "Môi trường này không cho ghi file. Cần database (DATABASE_URL) để lưu nội dung.",
      );
    }
    throw err;
  }
  return next;
}

export { getUploadsDir } from "@/lib/uploads";
