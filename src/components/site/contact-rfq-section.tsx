"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ZaloLink } from "@/components/zalo-link";
import { pickLocalized, pickQuoteLabel } from "@/lib/content/localize";
import {
  publicIndustries,
  RFQ_OTHER_INDUSTRY,
} from "@/lib/content/seed-entities";
import type {
  SiteContact,
  SiteIndustry,
  SiteQuoteOption,
} from "@/lib/content/types";
import { useLanguage } from "@/lib/i18n/language-provider";
import { readRfqParams } from "@/lib/rfq-deeplink";

type FormState = {
  name: string;
  company: string;
  email: string;
  phone: string;
  industry: string;
  solution: string;
  description: string;
};

const empty: FormState = {
  name: "",
  company: "",
  email: "",
  phone: "",
  industry: "",
  solution: "",
  description: "",
};

/** Flexible VN/international phone — do not block busy engineers. */
const PHONE_RE = /^[+0-9][0-9\s()./-]{6,22}$/;

export function ContactRfqSection({
  contact,
  quoteOptions,
  industries = [],
}: {
  contact: SiteContact;
  quoteOptions: SiteQuoteOption[];
  industries?: SiteIndustry[];
}) {
  const { lang, t } = useLanguage();
  const [form, setForm] = useState<FormState>(empty);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [contextApplied, setContextApplied] = useState(false);

  const optionValues = useMemo(
    () => new Set(quoteOptions.map((o) => o.value)),
    [quoteOptions],
  );

  const industryOptions = useMemo(() => {
    const fromCms = publicIndustries(industries).map((item) => ({
      value: item.id,
      label: pickLocalized(item, lang),
    }));
    const other = {
      value: RFQ_OTHER_INDUSTRY.id,
      label: pickLocalized(RFQ_OTHER_INDUSTRY, lang),
    };
    if (fromCms.length) return [...fromCms, other];
    return [
      ...t.contact.industries
        .filter((item) => !/^khác|other$/i.test(item.trim()))
        .map((item) => ({ value: item, label: item })),
      other,
    ];
  }, [industries, lang, t.contact.industries]);

  const applyDeepLink = useCallback(() => {
    const { service, project, note } = readRfqParams(window.location.search);
    setForm((prev) => {
      const next = { ...prev };
      if (service && optionValues.has(service)) {
        next.solution = service;
      }
      if ((project || note) && !prev.description.trim()) {
        const bits = [
          project ? `${t.projects.similarNotePrefix}: ${project}` : "",
          note,
        ].filter(Boolean);
        if (bits.length) {
          next.description = bits.join(" — ");
        }
      }
      return next;
    });
    if ((service && optionValues.has(service)) || project || note) {
      setContextApplied(true);
    }
  }, [optionValues, t.projects.similarNotePrefix]);

  useEffect(() => {
    applyDeepLink();
    const onNav = () => applyDeepLink();
    window.addEventListener("hashchange", onNav);
    window.addEventListener("popstate", onNav);
    return () => {
      window.removeEventListener("hashchange", onNav);
      window.removeEventListener("popstate", onNav);
    };
  }, [applyDeepLink]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    // Required: name, company, email, phone, solution.
    // Optional: industry, description (flexible for busy plant engineers).
    if (
      !form.name.trim() ||
      !form.company.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.solution
    ) {
      setStatus("error");
      setError(t.contact.validation.required);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setStatus("error");
      setError(t.contact.validation.email);
      return;
    }
    if (!PHONE_RE.test(form.phone.trim())) {
      setStatus("error");
      setError(t.contact.validation.phone);
      return;
    }

    setStatus("submitting");
    try {
      const params = new URLSearchParams(window.location.search);
      const { service, project } = readRfqParams(window.location.search);
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          lang,
          industryId: form.industry || undefined,
          solutionId: form.solution || undefined,
          projectId: project || params.get("project") || undefined,
          utmSource: params.get("utm_source") || undefined,
          utmMedium: params.get("utm_medium") || undefined,
          utmCampaign: params.get("utm_campaign") || undefined,
          referrer: document.referrer || undefined,
          pageUrl: window.location.href,
          // Keep deep-link service for logging if form solution already set
          service: service || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || t.contact.errorGeneric);
      setStatus("success");
      setForm(empty);
      setContextApplied(false);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : t.contact.errorGeneric);
    }
  }

  return (
    <section
      id="contact"
      className="section-y scroll-mt-28 border-t border-navy/10 bg-white max-md:pb-32"
    >
      {/* Legacy CMS / deep-links still using #bao-gia */}
      <div id="bao-gia" className="pointer-events-none relative -top-28 h-0 w-0" aria-hidden />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="max-w-2xl min-w-0">
          <p className="section-kicker">
            {t.contact.index} · {t.contact.kicker}
          </p>
          <h2 className="section-title">{t.contact.title}</h2>
          <div className="industrial-rule" />
          <p className="section-lead">{t.contact.lead}</p>
        </div>

        <div className="mt-8 grid gap-8 md:mt-10 md:gap-10 xl:grid-cols-[0.9fr_1.1fr] xl:gap-14">
        <div className="order-2 min-w-0 xl:order-1">
          <div className="border border-navy/15 bg-mist2 p-5 md:p-6 xl:p-7">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-balance break-words text-tb-accent-deep uppercase sm:tracking-[0.18em]">
              {t.contact.afterTitle}
            </p>
            <ol className="mt-4 space-y-4">
              {t.contact.afterSteps.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                  <span className="font-mono text-sm text-tb-accent-deep">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-pretty text-navy">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-charcoal/70">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-5 border border-navy/15 bg-white p-5 md:mt-6 md:p-6 xl:p-7">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-tb-accent-deep uppercase sm:tracking-[0.18em]">
              {t.contact.channels}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <a
                href={`tel:${contact.phoneTel}`}
                className="flex min-h-12 flex-col justify-center border border-navy/12 px-4 py-3 transition hover:border-tb-accent/40"
              >
                <span className="text-xs text-charcoal/60">Hotline</span>
                <span className="font-semibold text-navy">{contact.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex min-h-12 flex-col justify-center border border-navy/12 px-4 py-3 transition hover:border-tb-accent/40"
              >
                <span className="text-xs text-charcoal/60">Email</span>
                <span className="break-all font-semibold text-navy">{contact.email}</span>
              </a>
              <ZaloLink
                contact={contact}
                className="flex min-h-12 flex-col justify-center border border-navy/12 px-4 py-3 transition hover:border-tb-accent/40"
              >
                <span className="text-xs text-charcoal/60">{contact.zaloLabel}</span>
                <span className="font-semibold text-navy">{contact.zaloPhone}</span>
              </ZaloLink>
              <div className="flex min-h-12 flex-col justify-center border border-navy/12 px-4 py-3 sm:col-span-2 xl:col-span-1">
                <span className="text-xs text-charcoal/60">Address</span>
                <span className="text-sm text-pretty text-navy">{contact.address}</span>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="order-1 min-w-0 border border-navy/15 bg-mist2 p-5 md:p-7 xl:order-2 xl:p-8"
          noValidate
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-navy">
              {t.contact.formTitle}
            </h3>
            {contextApplied ? (
              <span className="font-mono text-[0.62rem] tracking-[0.14em] text-tb-accent-deep uppercase">
                {t.contact.contextBadge}
              </span>
            ) : null}
          </div>

          {status === "success" ? (
            <div
              className="mt-6 border border-tb-accent/40 bg-white p-5"
              role="status"
            >
              <p className="font-display text-lg font-semibold text-navy">
                {t.contact.successTitle}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
                {t.contact.success}
              </p>
              <p className="mt-4 font-mono text-[0.65rem] tracking-[0.16em] text-tb-accent-deep uppercase">
                {t.contact.successUrgent}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`tel:${contact.phoneTel}`}
                  className="inline-flex h-10 items-center border border-navy/20 px-4 text-sm font-semibold text-navy"
                >
                  Hotline {contact.phoneDisplay}
                </a>
                <ZaloLink
                  contact={contact}
                  className="inline-flex h-10 items-center border border-navy/20 px-4 text-sm font-semibold text-navy"
                >
                  {contact.zaloLabel}
                </ZaloLink>
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex h-10 items-center border border-navy/20 px-4 text-sm font-semibold text-navy"
                >
                  Email
                </a>
              </div>
              <button
                type="button"
                className="mt-5 text-sm font-semibold text-steel-blue hover:text-tb-accent-deep"
                onClick={() => setStatus("idle")}
              >
                {lang === "en" ? "Submit another request" : "Gửi yêu cầu khác"}
              </button>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <Field
                  label={t.contact.fields.name}
                  value={form.name}
                  onChange={(v) => patch("name", v)}
                  required
                  requiredMark={t.contact.requiredMark}
                />
                <Field
                  label={t.contact.fields.company}
                  value={form.company}
                  onChange={(v) => patch("company", v)}
                  required
                  requiredMark={t.contact.requiredMark}
                />
                <Field
                  label={t.contact.fields.email}
                  type="email"
                  value={form.email}
                  onChange={(v) => patch("email", v)}
                  required
                  requiredMark={t.contact.requiredMark}
                  autoComplete="email"
                />
                <Field
                  label={t.contact.fields.phone}
                  type="tel"
                  value={form.phone}
                  onChange={(v) => patch("phone", v)}
                  required
                  requiredMark={t.contact.requiredMark}
                  autoComplete="tel"
                />
                <label className="block text-sm md:col-span-1">
                  <span className="flex flex-wrap items-baseline gap-2 font-medium text-navy">
                    {t.contact.fields.industry}
                    <span className="font-mono text-[0.62rem] font-normal tracking-[0.12em] text-charcoal/55 uppercase">
                      {t.contact.optionalMark}
                    </span>
                  </span>
                  <select
                    className="field-control"
                    value={form.industry}
                    onChange={(e) => patch("industry", e.target.value)}
                  >
                    <option value="">—</option>
                    {industryOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm md:col-span-1">
                  <span className="flex flex-wrap items-baseline gap-2 font-medium text-navy">
                    {t.contact.fields.solution}
                    <span className="font-mono text-[0.62rem] font-normal tracking-[0.12em] text-tb-accent-deep uppercase">
                      {t.contact.requiredMark}
                    </span>
                  </span>
                  <select
                    className="field-control"
                    value={form.solution}
                    onChange={(e) => patch("solution", e.target.value)}
                    required
                  >
                    <option value="">—</option>
                    {quoteOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {pickQuoteLabel(opt, lang)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm md:col-span-2">
                  <span className="flex flex-wrap items-baseline gap-2 font-medium text-navy">
                    {t.contact.fields.description}
                    <span className="font-mono text-[0.62rem] font-normal tracking-[0.12em] text-charcoal/55 uppercase">
                      {t.contact.optionalMark}
                    </span>
                  </span>
                  <textarea
                    className="field-control min-h-28 py-3"
                    value={form.description}
                    onChange={(e) => patch("description", e.target.value)}
                    placeholder={t.contact.placeholders.description}
                  />
                </label>
              </div>

              {status === "error" && error ? (
                <p className="mt-4 text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={status === "submitting"}
                className="cta-primary mt-7 inline-flex w-full disabled:opacity-70 xl:w-auto"
              >
                {status === "submitting" ? t.contact.submitting : t.contact.submit}
              </button>
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-charcoal/65">
                {t.contact.confidentiality}
              </p>
            </>
          )}
        </form>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  requiredMark,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  requiredMark?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="flex flex-wrap items-baseline gap-2 font-medium text-navy">
        {label}
        {required && requiredMark ? (
          <span className="font-mono text-[0.62rem] font-normal tracking-[0.12em] text-tb-accent-deep uppercase">
            {requiredMark}
          </span>
        ) : null}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="field-control"
      />
    </label>
  );
}
