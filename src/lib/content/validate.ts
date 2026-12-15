import { isImageFit, isValidImagePosition } from "@/lib/content/image-display";
import type { SiteContent } from "@/lib/content/types";
import {
  MAX_VIDEO_CAPTION_LENGTH,
  isValidVideoUrl,
} from "@/lib/media/video";
import { isSafeHref, isSafeSrc } from "@/lib/safe-url";

function requireImageDisplay(
  label: string,
  imageFit: unknown,
  imagePosition: unknown,
): string | null {
  if (imageFit !== undefined && imageFit !== null && !isImageFit(imageFit)) {
    return `${label}: imageFit phải là "cover" hoặc "contain".`;
  }
  if (
    imagePosition !== undefined &&
    imagePosition !== null &&
    !isValidImagePosition(imagePosition)
  ) {
    return `${label}: imagePosition không hợp lệ.`;
  }
  return null;
}

function requireSafeHref(label: string, value: string): string | null {
  if (!isSafeHref(value)) {
    return `${label} không hợp lệ (chỉ cho phép #, /path, http:// hoặc https://).`;
  }
  return null;
}

function requireSafeSrc(label: string, value: string): string | null {
  if (!isSafeSrc(value)) {
    return `${label} không hợp lệ (chỉ cho phép /path hoặc http(s)://).`;
  }
  return null;
}

const PILLARS = new Set([
  "machinery",
  "robotics",
  "conveyor",
  "integration",
]);

/** Validate CMS payload; returns Vietnamese error message or null if OK. */
export function validateSiteContent(body: SiteContent): string | null {
  if (!body?.hero || !Array.isArray(body.solutions) || !Array.isArray(body.projects)) {
    return "Dữ liệu nội dung không hợp lệ.";
  }

  if (body.capabilities !== undefined && !Array.isArray(body.capabilities)) {
    return "Danh sách năng lực không hợp lệ.";
  }
  if (body.industries !== undefined && !Array.isArray(body.industries)) {
    return "Danh sách ngành không hợp lệ.";
  }

  for (const capability of body.capabilities ?? []) {
    if (!capability?.id?.trim()) return "Mỗi năng lực cần id.";
    if (!capability.titleVi?.trim()) {
      return `Năng lực (${capability.id}) cần tiêu đề tiếng Việt.`;
    }
    if (!capability.bodyVi?.trim()) {
      return `Năng lực (${capability.id}) cần mô tả tiếng Việt.`;
    }
  }

  for (const industry of body.industries ?? []) {
    if (!industry?.id?.trim()) return "Mỗi ngành cần id.";
    if (!industry.titleVi?.trim()) {
      return `Ngành (${industry.id}) cần tiêu đề tiếng Việt.`;
    }
  }

  const hrefChecks: [string, string][] = [
    ["CTA chính", body.hero.primaryCtaHref],
    ["CTA phụ", body.hero.secondaryCtaHref],
  ];
  for (const [label, value] of hrefChecks) {
    const err = requireSafeHref(label, value);
    if (err) return err;
  }

  const srcChecks: [string, string][] = [
    ["Ảnh hero", body.hero.image],
    ["Ảnh năng lực", body.about.image],
  ];
  for (const [label, value] of srcChecks) {
    const err = requireSafeSrc(label, value);
    if (err) return err;
  }

  {
    const err = requireImageDisplay(
      "Ảnh hero",
      body.hero.imageFit,
      body.hero.imagePosition,
    );
    if (err) return err;
  }
  {
    const err = requireImageDisplay(
      "Ảnh năng lực",
      body.about.imageFit,
      body.about.imagePosition,
    );
    if (err) return err;
  }

  for (const solution of body.solutions) {
    if (!solution.id?.trim()) return "Mỗi giải pháp cần id.";
    if (
      solution.pillarId !== undefined &&
      solution.pillarId !== null &&
      !PILLARS.has(solution.pillarId)
    ) {
      return `Giải pháp (${solution.id}): pillarId không hợp lệ.`;
    }
    const err = requireSafeSrc(`Ảnh giải pháp (${solution.id})`, solution.image);
    if (err) return err;
    const dispErr = requireImageDisplay(
      `Ảnh giải pháp (${solution.id})`,
      solution.imageFit,
      solution.imagePosition,
    );
    if (dispErr) return dispErr;
  }

  for (const project of body.projects) {
    if (!project.id?.trim()) return "Mỗi dự án cần id.";
    const imgErr = requireSafeSrc(`Ảnh dự án (${project.id})`, project.image);
    if (imgErr) return imgErr;
    const dispErr = requireImageDisplay(
      `Ảnh dự án (${project.id})`,
      project.imageFit,
      project.imagePosition,
    );
    if (dispErr) return dispErr;
    if (project.sourceUrl?.trim()) {
      const hrefErr = requireSafeHref(
        `URL dự án (${project.id})`,
        project.sourceUrl,
      );
      if (hrefErr) return hrefErr;
    }
    if (
      project.videoUrl !== undefined &&
      project.videoUrl !== null &&
      String(project.videoUrl).trim() !== "" &&
      !isValidVideoUrl(project.videoUrl)
    ) {
      return `Video dự án (${project.id}) không hợp lệ. Chỉ nhận MP4/WebM đã tải lên, YouTube hoặc Vimeo.`;
    }
    if (
      project.videoCaption !== undefined &&
      project.videoCaption !== null &&
      typeof project.videoCaption !== "string"
    ) {
      return `Chú thích video dự án (${project.id}) không hợp lệ.`;
    }
    if (
      typeof project.videoCaption === "string" &&
      project.videoCaption.length > MAX_VIDEO_CAPTION_LENGTH
    ) {
      return `Chú thích video dự án (${project.id}) tối đa ${MAX_VIDEO_CAPTION_LENGTH} ký tự.`;
    }
  }

  for (const option of body.quoteOptions ?? []) {
    if (!option.value?.trim() || !option.label?.trim()) {
      return "Option báo giá cần value và label.";
    }
  }

  if (body.contact?.zaloUrl?.trim()) {
    const zaloErr = requireSafeHref("URL Zalo", body.contact.zaloUrl);
    if (zaloErr) return zaloErr;
  }

  if (body.legal !== undefined && body.legal !== null) {
    if (typeof body.legal !== "object" || Array.isArray(body.legal)) {
      return "Thông tin pháp lý không hợp lệ.";
    }
    const textFields: [string, unknown, number][] = [
      ["Tên doanh nghiệp", body.legal.companyName, 240],
      ["Mã số thuế", body.legal.taxCode, 64],
      ["Số GPKD", body.legal.businessLicense, 120],
      ["Nơi cấp GPKD", body.legal.licenseIssuer, 240],
      ["Ngày cấp GPKD", body.legal.licenseDate, 64],
      ["Người đại diện", body.legal.representative, 160],
      ["Nhãn huy hiệu BCT", body.legal.bctBadgeLabel, 120],
    ];
    for (const [label, value, maxLen] of textFields) {
      if (value !== undefined && value !== null) {
        if (typeof value !== "string") return `${label} không hợp lệ.`;
        if (value.trim().length > maxLen) {
          return `${label} tối đa ${maxLen} ký tự.`;
        }
      }
    }
    if (
      body.legal.bctEnabled !== undefined &&
      typeof body.legal.bctEnabled !== "boolean"
    ) {
      return "Cờ hiển thị Bộ Công Thương không hợp lệ.";
    }
    const bctUrl = body.legal.bctRegistrationUrl?.trim() ?? "";
    if (bctUrl) {
      const bctHrefErr = requireSafeHref("URL Bộ Công Thương", bctUrl);
      if (bctHrefErr) return bctHrefErr;
      if (!/^https?:\/\//i.test(bctUrl)) {
        return "URL Bộ Công Thương phải bắt đầu bằng http:// hoặc https://.";
      }
    }
  }

  return null;
}
