"use client";

import { useLanguage } from "@/lib/i18n/language-provider";

export function ProcessSection() {
  const { t } = useLanguage();

  return (
    <section id="quy-trinh" className="section-y bg-white">
      <div className="site-shell-pad">
        <div className="max-w-2xl min-w-0">
          <p className="section-kicker">
            {t.process.index} · {t.process.kicker}
          </p>
          <h2 className="section-title">{t.process.title}</h2>
          <div className="industrial-rule" />
          <p className="section-lead">{t.process.lead}</p>
        </div>

        {/* Desktop: 5-col timeline. Tablet: purposeful 2-col. Mobile: vertical rail. */}
        <div className="relative mt-12 hidden xl:block">
          <div
            aria-hidden
            className="absolute top-5 right-0 left-0 h-px bg-navy/15"
          />
          <ol className="grid grid-cols-5 gap-6">
            {t.process.steps.map((step, index) => (
              <li key={step.title} className="relative min-w-0 pt-2">
                <span className="relative z-10 flex h-3 w-3 bg-tb-accent-deep ring-4 ring-white" />
                <p className="mt-5 font-mono text-sm tracking-[0.16em] text-tb-accent-deep">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-pretty text-navy">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/72">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <ol className="mt-10 hidden grid-cols-2 gap-x-8 gap-y-0 border-t border-navy/12 md:grid xl:hidden">
          {t.process.steps.map((step, index) => (
            <li
              key={step.title}
              className="min-w-0 border-b border-navy/12 py-7"
            >
              <p className="font-mono text-[0.7rem] tracking-[0.16em] text-tb-accent-deep">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-pretty text-navy">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/72">
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        <ol className="mt-10 space-y-0 border-l border-navy/15 md:hidden">
          {t.process.steps.map((step, index) => (
            <li key={step.title} className="relative pb-8 pl-7 last:pb-0">
              <span className="absolute top-1.5 -left-[5px] h-2.5 w-2.5 bg-tb-accent-deep" />
              <p className="font-mono text-[0.7rem] tracking-[0.16em] text-tb-accent-deep">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-pretty text-navy">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/72">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
