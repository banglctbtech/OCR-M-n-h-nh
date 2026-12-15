import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  /** Kept for call-site compatibility; badge works on dark and light. */
  variant?: "onDark" | "onLight";
  size?: "sm" | "md" | "lg";
  /** Badge already includes TBTech + tagline — leave false to avoid duplicate text. */
  showWordmark?: boolean;
  className?: string;
};

/** Intrinsic badge aspect ~1086×302 */
const sizes = {
  sm: { height: 32, width: 115 },
  md: { height: 40, width: 144 },
  lg: { height: 52, width: 187 },
} as const;

export function BrandLogo({
  size = "md",
  showWordmark = false,
  className,
}: BrandLogoProps) {
  const dim = sizes[size];

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/images/brand/tbtech-badge.png"
        alt="TBTech — Smart Solutions. Done Right."
        width={dim.width}
        height={dim.height}
        className="h-auto w-auto max-h-full shrink-0 object-contain"
        style={{ height: dim.height, width: "auto" }}
        priority={size === "md" || size === "lg"}
      />
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-semibold tracking-[0.04em] text-steel",
              size === "lg" && "text-xl",
              size === "md" && "text-base md:text-lg",
              size === "sm" && "text-sm",
            )}
          >
            Thạch Bích
          </span>
        </span>
      ) : null}
    </span>
  );
}
