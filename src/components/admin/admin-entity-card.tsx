"use client";

import { cn } from "@/lib/utils";

type AdminEntityCardProps = {
  index: number;
  id: string;
  title: string;
  imageSrc?: string;
  badges?: string[];
  meta?: string;
  expanded: boolean;
  onToggle: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onDelete?: () => void;
  children: React.ReactNode;
};

/** Compact collapsible admin card with eager thumbnail preview. */
export function AdminEntityCard({
  index,
  id,
  title,
  imageSrc,
  badges = [],
  meta,
  expanded,
  onToggle,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  onDelete,
  children,
}: AdminEntityCardProps) {
  return (
    <article className="border border-border bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-border/70 px-4 py-3 md:px-5">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-expanded={expanded}
        >
          <div className="relative h-12 w-16 shrink-0 overflow-hidden border border-border bg-[#EEF2F4]">
            {imageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageSrc}
                alt=""
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full items-center justify-center font-mono text-[0.55rem] text-muted-foreground">
                —
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-brand-deep uppercase">
              {String(index + 1).padStart(2, "0")} · {id}
            </p>
            <p className="truncate font-display text-base font-semibold text-steel">
              {title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {badges.map((badge) => (
                <span
                  key={badge}
                  className="border border-border bg-[#F5F7F8] px-1.5 py-0.5 font-mono text-[0.6rem] tracking-wide text-muted-foreground uppercase"
                >
                  {badge}
                </span>
              ))}
              {meta ? (
                <span className="font-mono text-[0.6rem] text-muted-foreground">
                  {meta}
                </span>
              ) : null}
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {onMoveUp ? (
            <button
              type="button"
              className="border border-border px-2.5 py-1 text-xs disabled:opacity-40"
              disabled={!canMoveUp}
              onClick={onMoveUp}
            >
              ↑
            </button>
          ) : null}
          {onMoveDown ? (
            <button
              type="button"
              className="border border-border px-2.5 py-1 text-xs disabled:opacity-40"
              disabled={!canMoveDown}
              onClick={onMoveDown}
            >
              ↓
            </button>
          ) : null}
          <button
            type="button"
            className={cn(
              "border px-2.5 py-1 text-xs font-medium",
              expanded
                ? "border-brand/40 bg-brand/10 text-brand-deep"
                : "border-border bg-white",
            )}
            onClick={onToggle}
          >
            {expanded ? "Thu gọn" : "Sửa"}
          </button>
          {onDelete ? (
            <button
              type="button"
              className="border border-destructive/30 px-2.5 py-1 text-xs text-destructive"
              onClick={onDelete}
            >
              Xóa
            </button>
          ) : null}
        </div>
      </div>

      {expanded ? <div className="p-5 md:p-6">{children}</div> : null}
    </article>
  );
}
