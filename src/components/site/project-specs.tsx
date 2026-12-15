import {
  pickReferencePrice,
  pickSpecLabel,
  pickSpecValue,
  type Lang,
} from "@/lib/content/localize";
import type { SiteProject } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type SpecsCopy = {
  specsTitle: string;
  referencePriceTitle: string;
  referencePriceDisclaimer: string;
};

export function ProjectSpecsTable({
  project,
  lang,
  copy,
  compact = false,
}: {
  project: SiteProject;
  lang: Lang;
  copy: SpecsCopy;
  compact?: boolean;
}) {
  const specs = (project.specs ?? []).filter(
    (row) => row.label.trim() || row.value.trim(),
  );
  if (!specs.length) return null;

  return (
    <div className={cn(compact ? "space-y-2" : "space-y-3")}>
      <h3
        className={cn(
          "font-mono font-medium tracking-[0.16em] text-steel-blue uppercase",
          compact ? "text-[0.65rem]" : "text-[0.7rem]",
        )}
      >
        {copy.specsTitle}
      </h3>
      <dl
        className={cn(
          "border border-navy/12",
          compact ? "divide-y divide-navy/10" : "grid sm:grid-cols-2",
        )}
      >
        {specs.map((row, i) => {
          const label = pickSpecLabel(row, lang);
          const value = pickSpecValue(row, lang);
          return (
            <div
              key={`${label}-${i}`}
              className={cn(
                compact
                  ? "grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] gap-2 px-3 py-2"
                  : "flex flex-col gap-1 border-navy/10 px-4 py-3 even:bg-mist2/60 sm:border-b sm:odd:border-r",
              )}
            >
              <dt className="font-mono text-[0.65rem] tracking-[0.08em] text-steel-blue uppercase">
                {label}
              </dt>
              <dd
                className={cn(
                  "text-sm font-medium text-navy",
                  compact ? "text-right sm:text-left" : "",
                )}
              >
                {value}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function ProjectReferencePrice({
  project,
  lang,
  copy,
  compact = false,
}: {
  project: SiteProject;
  lang: Lang;
  copy: SpecsCopy;
  compact?: boolean;
}) {
  const price = pickReferencePrice(project, lang);
  if (!price) return null;

  return (
    <aside
      className={cn(
        "border-l-2 border-tb-accent bg-mist2",
        compact ? "px-3 py-2.5" : "px-4 py-3.5",
      )}
    >
      <p className="font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-deep uppercase">
        {copy.referencePriceTitle}
      </p>
      <p
        className={cn(
          "mt-1.5 font-display font-semibold text-navy",
          compact ? "text-sm" : "text-base",
        )}
      >
        {price}
      </p>
      <p className="mt-1.5 text-[0.7rem] leading-relaxed text-charcoal/70">
        {copy.referencePriceDisclaimer}
      </p>
    </aside>
  );
}
