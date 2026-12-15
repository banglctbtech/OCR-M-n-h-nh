/**
 * Compat check: hydrate a legacy site_content payload (no capabilities /
 * industries / solutionIds / industryIds) through normalizeSiteContent
 * without data loss on media fields.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const LEGACY = {
  version: 3,
  updatedAt: "2026-01-01T00:00:00.000Z",
  hero: {
    brandName: "Thạch Bích",
    brandTag: "Tbtech",
    headline: "Legacy headline",
    supporting: "Legacy supporting",
    primaryCtaLabel: "CTA",
    primaryCtaHref: "#contact",
    secondaryCtaLabel: "Solutions",
    secondaryCtaHref: "#giai-phap",
    image: "/images/hero-factory.jpg",
    imageAlt: "hero",
    imageFit: "cover",
    imagePosition: "58% center",
  },
  solutions: [
    {
      id: "gia-cong",
      titleVi: "Gia công",
      titleEn: "Machining",
      copy: "Copy",
      bullets: ["A"],
      image: "/images/solutions/solution-machining.jpg",
      imageAlt: "cnc",
      imageFit: "contain",
      imagePosition: "center",
    },
    {
      id: "bang-tai",
      titleVi: "Băng tải",
      titleEn: "Conveyor",
      copy: "Copy",
      bullets: ["B"],
      image: "/images/solutions/solution-conveyor.jpg",
      imageAlt: "cv",
    },
  ],
  projects: [
    {
      id: "cnc-milling",
      name: "Gia công phay CNC",
      category: "gia-cong",
      industry: "Cơ khí chính xác · Chi tiết máy",
      outcome: "Outcome",
      detail: "Detail",
      image: "/images/projects/cnc-mill.jpg",
      imageAlt: "mill",
      sourceUrl: "https://tbtech.com.vn/",
      quoteValue: "gia-cong",
      imageFit: "cover",
      imagePosition: "40% 30%",
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      videoCaption: "Demo clip",
    },
  ],
  projectFilters: [{ id: "all", label: "Tất cả" }],
  about: {
    kicker: "k",
    title: "About",
    body: "Body",
    bullets: ["one"],
    image: "/images/about-capability.jpg",
    imageAlt: "about",
  },
  contact: {
    phoneDisplay: "090",
    phoneTel: "+8490",
    email: "legacy@example.com",
    address: "Addr",
    zaloLabel: "Zalo",
    zaloPhone: "090",
    zaloUrl: "https://zalo.me/090",
    zaloAppUrl: "zalo://",
    zaloAppUrlIntl: "zalo://",
  },
  quoteOptions: [{ value: "gia-cong", label: "Gia công" }],
  quoteIntro: "Intro",
};

const helper = `
import { normalizeSiteContent } from "./src/lib/content/normalize.ts";
const legacy = ${JSON.stringify(LEGACY)};
const next = normalizeSiteContent(legacy);
const report = {
  solutions: next.solutions.length,
  projects: next.projects.length,
  capabilities: next.capabilities.length,
  industries: next.industries.length,
  project0: {
    id: next.projects[0]?.id,
    solutionIds: next.projects[0]?.solutionIds,
    industryIds: next.projects[0]?.industryIds,
    quoteSolutionId: next.projects[0]?.quoteSolutionId,
    imageFit: next.projects[0]?.imageFit,
    imagePosition: next.projects[0]?.imagePosition,
    videoUrl: next.projects[0]?.videoUrl,
    category: next.projects[0]?.category,
    quoteValue: next.projects[0]?.quoteValue,
    industry: next.projects[0]?.industry,
    specs: next.projects[0]?.specs,
    referencePrice: next.projects[0]?.referencePrice,
    referencePriceEn: next.projects[0]?.referencePriceEn,
  },
  quoteOptions: next.quoteOptions.length,
  filters: next.projectFilters.length,
  aboutImage: next.about.image,
  contactEmail: next.contact.email,
  heroImageFit: next.hero.imageFit,
  solution0Flags: {
    showInHeroScope: next.solutions[0]?.showInHeroScope,
    pillarId: next.solutions[0]?.pillarId,
  },
  legalDefaults: {
    bctEnabled: next.legal?.bctEnabled,
    taxCode: next.legal?.taxCode,
    companyName: next.legal?.companyName,
  },
};
console.log(JSON.stringify(report));
`;

const out = execFileSync("npx", ["--yes", "tsx", "-e", helper], {
  cwd: root,
  encoding: "utf8",
  env: process.env,
});
const report = JSON.parse(out.trim().split("\n").pop());

assert.equal(report.solutions, 2, "solutions preserved");
assert.equal(report.projects, 1, "projects preserved");
assert.ok(report.capabilities >= 6, "capabilities seeded");
assert.equal(report.industries, 7, "exactly 7 canonical industries (no khac)");
assert.deepEqual(report.project0.solutionIds, ["gia-cong"]);
assert.equal(report.project0.quoteSolutionId, "gia-cong");
assert.equal(report.project0.category, "gia-cong");
assert.equal(report.project0.quoteValue, "gia-cong");
assert.equal(report.project0.imageFit, "cover");
assert.equal(report.project0.imagePosition, "40% 30%");
assert.equal(
  report.project0.videoUrl,
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
);
assert.ok(report.project0.industryIds?.length >= 1, "industryIds fuzzy-mapped");
assert.deepEqual(report.project0.specs, [], "legacy project specs default []");
assert.equal(report.project0.referencePrice, "", "legacy referencePrice default empty");
assert.equal(
  report.project0.referencePriceEn,
  "",
  "legacy referencePriceEn default empty",
);
assert.equal(report.aboutImage, "/images/about-capability.jpg");
assert.equal(report.contactEmail, "legacy@example.com");
assert.equal(report.heroImageFit, "cover");
assert.ok(report.quoteOptions >= 2, "quote options derived");
assert.ok(report.filters >= 2, "filters derived");
assert.equal(report.legalDefaults.bctEnabled, false, "legacy legal bctEnabled defaults false");
assert.equal(report.legalDefaults.taxCode, "", "legacy legal taxCode defaults empty");
assert.equal(report.legalDefaults.companyName, "", "legacy legal companyName defaults empty");

// Extra logistics consolidation check
const helper2 = `
import { normalizeSiteContent } from "./src/lib/content/normalize.ts";
const legacy = ${JSON.stringify(LEGACY)};
legacy.industries = [
  { id: "khac", titleVi: "Khác", titleEn: "Other" },
  { id: "dup-1", titleVi: "Logistics nội bộ · Chuyển kiện" },
  { id: "dup-2", titleVi: "Vận chuyển nội bộ nhà máy" },
  { id: "dup-3", titleVi: "Kho nội bộ · Lắp ráp" },
];
legacy.projects.push({
  id: "agv-case",
  name: "AGV",
  category: "agv-amr",
  industry: "Logistics nội bộ · Chuyển kiện",
  outcome: "o",
  detail: "d",
  image: "/images/projects/cnc-mill.jpg",
  imageAlt: "a",
  sourceUrl: "https://tbtech.com.vn/",
  quoteValue: "agv-amr",
});
const next = normalizeSiteContent(legacy);
const ids = next.industries.map((i) => i.id);
const titlesEn = Object.fromEntries(next.industries.map((i) => [i.id, i.titleEn]));
const agv = next.projects.find((p) => p.id === "agv-case");
console.log(JSON.stringify({
  ids,
  hasKhac: ids.includes("khac"),
  hasLogistics: ids.includes("logistics-kho-van"),
  logisticsEn: titlesEn["logistics-kho-van"],
  agvIndustryIds: agv?.industryIds,
  count: ids.length,
}));
`;
const out2 = execFileSync("npx", ["--yes", "tsx", "-e", helper2], {
  cwd: root,
  encoding: "utf8",
  env: process.env,
});
const report2 = JSON.parse(out2.trim().split("\n").pop());
assert.equal(report2.hasKhac, false, "khac stripped from industries");
assert.equal(report2.hasLogistics, true, "logistics-kho-van present");
assert.equal(
  report2.logisticsEn,
  "Intralogistics & Warehousing",
  "logistics has EN title",
);
assert.deepEqual(report2.agvIndustryIds, ["logistics-kho-van"]);
assert.equal(report2.count, 7, "duplicates collapsed to 7");

console.log("PASS normalizeSiteContent legacy hydration");
console.log(JSON.stringify({ report, report2 }, null, 2));
