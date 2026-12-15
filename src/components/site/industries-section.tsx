"use client";

import { useMemo } from "react";
import { pickLocalized } from "@/lib/content/localize";
import { publicIndustries } from "@/lib/content/seed-entities";
import type {
  SiteIndustry,
  SiteProject,
  SiteSolution,
} from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";

export function IndustriesSection({
  industries = [],
  projects = [],
  solutions = [],
}: {
  industries?: SiteIndustry[];
  projects?: SiteProject[];
  solutions?: SiteSolution[];
}) {
  const { lang, t } = useLanguage();

  const items = useMemo(() => {
    const fromCms = publicIndustries(industries);
    if (fromCms.length) return fromCms;
    return t.industries.items.map((title, index) => ({
      id: `dict-${index}`,
      titleVi: title,
      titleEn: title,
    }));
  }, [industries, t.industries.items]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const industry of items) {
      const projectHits = projects.filter((p) =>
        (p.industryIds ?? []).includes(industry.id),
      ).length;
      const solutionHits = solutions.filter((s) =>
        (s.industryIds ?? []).includes(industry.id),
      ).length;
      map.set(industry.id, projectHits + solutionHits);
    }
    return map;
  }, [items, projects, solutions]);

  return (
    <section id="nganh" className="section-y border-y border-navy/10 bg-white">
      <div className="site-shell-pad">
        <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-12 xl:grid-cols-[0.7fr_1.3fr] xl:gap-20">
          <div className="min-w-0 md:sticky md:top-28 md:self-start">
            <p className="section-kicker">
              {t.industries.index} · {t.industries.kicker}
            </p>
            <h2 className="section-title">{t.industries.title}</h2>
            <div className="industrial-rule" />
            <p className="section-lead">{t.industries.lead}</p>
          </div>

          <ol className="min-w-0 border-t border-navy/15">
            {items.map((item, index) => {
              const count = counts.get(item.id) ?? 0;
              return (
                <li
                  key={item.id}
                  className="group grid grid-cols-[3.5rem_1fr] items-baseline gap-3 border-b border-navy/15 py-4 md:grid-cols-[5rem_1fr_auto] md:gap-6 md:py-5 xl:grid-cols-[6.5rem_1fr_auto] xl:gap-8 xl:py-6"
                >
                  <span className="font-mono text-sm tracking-[0.12em] text-tb-accent-deep md:text-base">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <a
                    href="#du-an"
                    className="min-w-0 font-display text-base font-semibold tracking-tight text-pretty text-navy transition group-hover:text-tb-accent-deep md:text-lg xl:text-xl"
                  >
                    {pickLocalized(item, lang)}
                    {count > 0 ? (
                      <span className="ml-2 font-mono text-[0.65rem] font-normal tracking-[0.12em] text-charcoal/45 uppercase">
                        {count}
                      </span>
                    ) : null}
                  </a>
                  <span
                    aria-hidden
                    className="hidden h-px w-10 bg-navy/20 transition group-hover:w-14 group-hover:bg-tb-accent-deep md:block"
                  />
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
