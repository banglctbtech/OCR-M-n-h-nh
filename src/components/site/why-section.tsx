"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/i18n/language-provider";

export function WhySection() {
  const { t } = useLanguage();

  return (
    <section id="vi-sao" className="section-y bg-mist2">
      <div className="site-shell-pad">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8 xl:gap-10">
          <div className="min-w-0 md:col-span-5">
            <p className="section-kicker">
              {t.why.index} · {t.why.kicker}
            </p>
            <h2 className="section-title">{t.why.title}</h2>
            <div className="industrial-rule" />

            <div className="frame-arch relative mt-8 overflow-hidden border border-navy/15 bg-navy md:mt-10">
              <div className="relative aspect-[16/10] md:aspect-[16/11]">
                <Image
                  src="/images/service-jig-metal.jpg"
                  alt="Custom metal jig and fixture fabrication"
                  fill
                  loading="eager"
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="img-industrial object-cover"
                  style={{ objectPosition: "center 40%" }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
              </div>
              <div className="p-5 md:p-6 xl:p-8">
                <p className="font-mono text-[0.65rem] tracking-[0.22em] text-tb-accent-bright uppercase">
                  TBTech workshop
                </p>
                <p className="mt-3 font-display text-xl font-semibold leading-snug text-pretty text-white md:text-2xl xl:text-[1.75rem]">
                  Quality · Delivery · Cost · Service · Engineering
                </p>
              </div>
            </div>
          </div>

          <div className="min-w-0 md:col-span-7 md:pt-8 xl:pt-16">
            <ul>
              {t.why.points.map((point, index) => (
                <li
                  key={point.title}
                  className="grid grid-cols-[3.25rem_1fr] gap-4 border-b border-navy/12 py-6 first:pt-0 last:border-0 md:grid-cols-[4rem_1fr] md:gap-5 md:py-7 xl:py-8"
                >
                  <span className="font-mono text-2xl tracking-tight text-tb-accent-deep md:text-3xl">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold tracking-tight text-pretty text-navy md:text-xl">
                      {point.title}
                    </h3>
                    <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-charcoal/72 md:mt-2.5 md:text-[0.95rem]">
                      {point.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
