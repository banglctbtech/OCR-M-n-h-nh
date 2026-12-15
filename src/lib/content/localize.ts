export type Lang = "vi" | "en";

type LocalizedTitle = {
  titleVi: string;
  titleEn?: string;
};

type LocalizedBody = {
  bodyVi: string;
  bodyEn?: string;
};

type LocalizedCopy = {
  copy: string;
  copyEn?: string;
};

type LocalizedBullets = {
  bullets: string[];
  bulletsEn?: string[];
};

type LocalizedName = {
  name: string;
  nameEn?: string;
};

type LocalizedFilter = {
  label: string;
  labelEn?: string;
};

type LocalizedQuote = {
  label: string;
  labelEn?: string;
};

function nonEmpty(value: string | undefined | null): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Prefer EN when requested and present; otherwise fall back to VI. */
export function pickLocalized(
  entity: LocalizedTitle,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.titleEn)) return entity.titleEn.trim();
  return entity.titleVi;
}

export function pickLocalizedBody(
  entity: LocalizedBody,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.bodyEn)) return entity.bodyEn.trim();
  return entity.bodyVi;
}

export function pickLocalizedCopy(
  entity: LocalizedCopy,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.copyEn)) return entity.copyEn.trim();
  return entity.copy;
}

export function pickLocalizedBullets(
  entity: LocalizedBullets,
  lang: Lang,
): string[] {
  if (lang === "en" && entity.bulletsEn?.length) return entity.bulletsEn;
  return entity.bullets;
}

export function pickLocalizedName(
  entity: LocalizedName,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.nameEn)) return entity.nameEn.trim();
  return entity.name;
}

export function pickFilterLabel(
  entity: LocalizedFilter,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.labelEn)) return entity.labelEn.trim();
  return entity.label;
}

export function pickQuoteLabel(
  entity: LocalizedQuote,
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(entity.labelEn)) return entity.labelEn.trim();
  return entity.label;
}

type LocalizedSpec = {
  label: string;
  value: string;
  labelEn?: string;
  valueEn?: string;
};

export function pickSpecLabel(spec: LocalizedSpec, lang: Lang): string {
  if (lang === "en" && nonEmpty(spec.labelEn)) return spec.labelEn.trim();
  return spec.label;
}

export function pickSpecValue(spec: LocalizedSpec, lang: Lang): string {
  if (lang === "en" && nonEmpty(spec.valueEn)) return spec.valueEn.trim();
  return spec.value;
}

export function pickReferencePrice(
  project: { referencePrice?: string; referencePriceEn?: string },
  lang: Lang,
): string {
  if (lang === "en" && nonEmpty(project.referencePriceEn)) {
    return project.referencePriceEn.trim();
  }
  return (project.referencePrice ?? "").trim();
}
