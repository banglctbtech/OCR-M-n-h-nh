"use client";

import { cn } from "@/lib/utils";

export type RelationOption = {
  id: string;
  label: string;
};

type RelationChecklistProps = {
  label: string;
  options: RelationOption[];
  value: string[];
  onChange: (next: string[]) => void;
  emptyHint?: string;
  className?: string;
};

/** Multi-select checklist / tag picker for CMS relational links. */
export function RelationChecklist({
  label,
  options,
  value,
  onChange,
  emptyHint = "Chưa có mục để chọn.",
  className,
}: RelationChecklistProps) {
  const selected = new Set(value);

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange([...next]);
  }

  return (
    <fieldset className={cn("space-y-2", className)}>
      <legend className="flex flex-wrap items-baseline gap-2 text-sm font-medium">
        <span>{label}</span>
        <span className="font-mono text-[0.65rem] font-normal tracking-[0.12em] text-muted-foreground uppercase">
          {selected.size}/{options.length} đã chọn
        </span>
      </legend>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyHint}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const active = selected.has(option.id);
            return (
              <label
                key={option.id}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1.5 text-sm transition",
                  active
                    ? "border-brand bg-brand/10 text-brand-deep"
                    : "border-border bg-white text-steel hover:border-brand/40",
                )}
              >
                <input
                  type="checkbox"
                  className="accent-[var(--brand,#0B6E4F)]"
                  checked={active}
                  onChange={() => toggle(option.id)}
                />
                <span className="max-w-[16rem] truncate">{option.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
