"use client";

import { useLanguage } from "@/lib/i18n/language-provider";

/** Honest engineering trust signals only — no fabricated certs/stats. */
export function TrustBand() {
  const { t } = useLanguage();

  return (
    <section
      aria-label={t.trust.kicker}
      className="section-y border-y border-navy/10 bg-mist2 !py-14 md:!py-16 xl:!py-20"
    >
      <div className="site-shell-pad">
        <div className="max-w-2xl min-w-0">
          <p className="section-kicker">{t.trust.kicker}</p>
          <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-pretty text-navy md:text-2xl xl:text-[1.75rem]">
            {t.trust.title}
          </h2>
          <div className="industrial-rule" />
        </div>
        <ul className="mt-8 grid gap-0 border border-navy/12 bg-white sm:grid-cols-2 xl:mt-10 xl:grid-cols-4">
          {t.trust.items.map((item, index) => (
            <li
              key={item.title}
              className="min-w-0 border-b border-navy/12 p-5 last:border-b-0 sm:border-b sm:odd:border-r xl:border-b-0 xl:border-r xl:last:border-r-0 md:p-6"
            >
              <p className="font-mono text-[0.65rem] tracking-[0.18em] text-tb-accent-deep">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-3 font-display text-base font-semibold tracking-tight text-pretty text-navy">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/72">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
