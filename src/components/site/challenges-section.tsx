"use client";

import { useLanguage } from "@/lib/i18n/language-provider";

export function ChallengesSection() {
  const { t } = useLanguage();

  return (
    <section id="thach-thuc" className="border-b border-navy/10 bg-white">
      {/* Tablet+: intentional asymmetric 2-col — not a squeezed desktop clone */}
      <div className="mx-auto grid max-w-6xl md:grid-cols-[0.9fr_1.1fr] xl:grid-cols-[0.78fr_1.22fr]">
        <div className="flex min-w-0 flex-col justify-between border-b border-navy/10 px-5 py-14 md:border-r md:border-b-0 md:px-8 md:py-20 xl:py-28">
          <div className="max-w-lg">
            <p className="section-kicker">
              {t.challenges.index} · {t.challenges.kicker}
            </p>
            <h2 className="section-title max-w-[24ch]">{t.challenges.title}</h2>
            <div className="industrial-rule" />
            <p className="section-lead">{t.challenges.lead}</p>
          </div>

          <div className="mt-12 hidden border-t border-navy/15 pt-6 md:block xl:mt-16">
            <p className="font-mono text-[0.68rem] tracking-[0.22em] text-steel-blue uppercase">
              Section {t.challenges.index}
            </p>
            <p className="mt-2 text-sm text-charcoal/65">{t.challenges.kicker}</p>
          </div>
        </div>

        <div className="min-w-0 bg-mist2 px-5 py-12 md:px-8 md:py-16 xl:px-10 xl:py-20">
          <ol>
            {t.challenges.items.map((item, index) => (
              <li
                key={item.title}
                className="group grid grid-cols-[3.25rem_1fr] gap-3 border-b border-navy/12 py-6 last:border-0 md:grid-cols-[3.75rem_1fr] md:gap-5 md:py-7 xl:grid-cols-[4.25rem_1fr] xl:gap-8 xl:py-8"
              >
                <span className="pt-1 font-mono text-xl tracking-tight text-tb-accent-deep transition group-hover:text-navy md:text-2xl xl:text-3xl">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-pretty text-navy md:text-xl xl:text-[1.35rem]">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-charcoal/72 md:mt-2.5 md:text-[0.95rem]">
                    {item.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
