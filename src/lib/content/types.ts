export type ImageFit = "cover" | "contain";

export type SiteContact = {
  phoneDisplay: string;
  phoneTel: string;
  email: string;
  address: string;
  zaloLabel: string;
  zaloPhone: string;
  zaloUrl: string;
  zaloAppUrl: string;
  zaloAppUrlIntl: string;
};

/** Optional legal entity & Bộ Công Thương (online.gov.vn) readiness metadata. */
export type SiteLegal = {
  companyName?: string;
  taxCode?: string;
  businessLicense?: string;
  licenseIssuer?: string;
  licenseDate?: string;
  representative?: string;
  bctEnabled?: boolean;
  bctRegistrationUrl?: string;
  bctBadgeLabel?: string;
};

/** Optional per-image display metadata (absent = cover @ 50% 50%). */
export type ImageDisplayFields = {
  imageFit?: ImageFit;
  imagePosition?: string;
};

export type SiteHero = {
  brandName: string;
  brandTag: string;
  headline: string;
  supporting: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  image: string;
  imageAlt: string;
} & ImageDisplayFields;

export type SolutionPillarId =
  | "machinery"
  | "robotics"
  | "conveyor"
  | "integration";

export type SiteSolution = {
  id: string;
  titleVi: string;
  titleEn: string;
  /** Vietnamese body (legacy field name kept for compatibility). */
  copy: string;
  /** Optional English body; falls back to `copy`. */
  copyEn?: string;
  bullets: string[];
  /** Optional English bullets; falls back to `bullets`. */
  bulletsEn?: string[];
  image: string;
  imageAlt: string;
  pillarId?: SolutionPillarId;
  industryIds?: string[];
  capabilityIds?: string[];
  showInHeroScope?: boolean;
  showInVisualStrip?: boolean;
  sortOrder?: number;
} & ImageDisplayFields;

export type SiteCapability = {
  id: string;
  titleVi: string;
  titleEn?: string;
  bodyVi: string;
  bodyEn?: string;
  sortOrder?: number;
};

export type SiteIndustry = {
  id: string;
  titleVi: string;
  titleEn?: string;
  sortOrder?: number;
};

/** Optional structured technical specification row for a project. */
export type SiteProjectSpec = {
  label: string;
  value: string;
  labelEn?: string;
  valueEn?: string;
};

export type SiteProject = {
  id: string;
  name: string;
  nameEn?: string;
  /** Legacy single category (= solution id). Kept for backward compatibility. */
  category: string;
  /** Legacy free-text industry tag. Kept for backward compatibility. */
  industry: string;
  outcome: string;
  detail: string;
  image: string;
  imageAlt: string;
  sourceUrl: string;
  /** Legacy RFQ preselect (= solution id). Kept for backward compatibility. */
  quoteValue: string;
  /** Linked solution ids (primary relational field). */
  solutionIds?: string[];
  /** Linked industry ids. */
  industryIds?: string[];
  capabilityIds?: string[];
  /** RFQ form default solution id. */
  quoteSolutionId?: string;
  /** Optional uploaded MP4/WebM path or YouTube/Vimeo URL. */
  videoUrl?: string;
  /** Optional short caption shown under the video modal. */
  videoCaption?: string;
  /**
   * Optional technical specification rows.
   * Empty / blank rows are dropped on normalize — public UI hides the block when empty.
   */
  specs?: SiteProjectSpec[];
  /**
   * Optional indicative budget range (VI).
   * Empty string hides the public callout; never invent prices.
   */
  referencePrice?: string;
  /** Optional English indicative budget range. */
  referencePriceEn?: string;
} & ImageDisplayFields;

export type SiteProjectFilter = {
  id: string;
  label: string;
  labelEn?: string;
};

export type SiteAbout = {
  kicker: string;
  title: string;
  body: string;
  bullets: string[];
  image: string;
  imageAlt: string;
} & ImageDisplayFields;

export type SiteQuoteOption = {
  value: string;
  label: string;
  labelEn?: string;
};

export type SiteContent = {
  version: number;
  updatedAt: string;
  hero: SiteHero;
  solutions: SiteSolution[];
  capabilities: SiteCapability[];
  industries: SiteIndustry[];
  projects: SiteProject[];
  projectFilters: SiteProjectFilter[];
  about: SiteAbout;
  contact: SiteContact;
  legal?: SiteLegal;
  quoteOptions: SiteQuoteOption[];
  quoteIntro: string;
};
