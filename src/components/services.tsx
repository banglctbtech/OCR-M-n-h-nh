"use client";

import Image from "next/image";
import { useReveal } from "@/hooks/use-reveal";

const services = [
  {
    id: "tu-dong-hoa",
    quoteValue: "tu-dong-hoa",
    title: "Tự động hóa nhà xưởng",
    copy: "Thiết kế và triển khai dây chuyền tự động đồng bộ với nhịp sản xuất thực tế của nhà máy.",
    bullets: [
      "Băng tải, robot xếp hàng và trạm chuyển pallet",
      "Đồ gá tự động, cảm biến và logic điều khiển",
      "Tích hợp AGV / luồng vật tư nội bộ",
    ],
    image: "/images/service-automation.jpg",
    alt: "Robot công nghiệp tự động hóa trên dây chuyền nhà xưởng",
  },
  {
    id: "gia-cong",
    quoteValue: "gia-cong",
    title: "Gia công cơ khí chính xác",
    copy: "Gia công chi tiết theo bản vẽ kỹ thuật với độ hoàn thiện và dung sai phục vụ lắp ráp công nghiệp.",
    bullets: [
      "Phay CNC, tiện CNC và cắt dây EDM",
      "Kiểm tra kích thước / bề mặt theo lot",
      "Từ phôi đến thành phẩm sẵn sàng lắp ráp",
    ],
    image: "/images/service-machining-cnc.jpg",
    alt: "Máy CNC gia công kim loại với dung dịch làm mát",
  },
  {
    id: "che-tao-jig",
    quoteValue: "che-tao-jig",
    title: "Chế tạo jig",
    copy: "Chế tạo jig và đồ gá theo từng công đoạn lắp ráp hoặc kiểm tra, rút ngắn setup và giữ độ lặp lại.",
    bullets: [
      "Jig kẹp / định vị theo bản vẽ khách hàng",
      "Trạm jig tự động cắt tem và kiểm tra",
      "Chuẩn hóa chu kỳ thao tác trên dây chuyền",
    ],
    image: "/images/service-jig-metal.jpg",
    alt: "Jig và đồ gá kim loại kẹp chi tiết trên bàn gia công",
  },
] as const;

function ServiceBlock({
  service,
  index,
}: {
  service: (typeof services)[number];
  index: number;
}) {
  const ref = useReveal<HTMLElement>();
  const reverse = index % 2 === 1;

  return (
    <article
      id={service.id}
      ref={ref}
      className={`reveal grid items-center gap-8 border border-border/80 bg-card p-4 md:grid-cols-2 md:gap-10 md:p-6 ${
        reverse ? "md:[&>*:first-child]:order-2" : ""
      }`}
      style={{ transitionDelay: `${index * 90}ms` }}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <Image
          src={service.image}
          alt={service.alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover transition duration-700 hover:scale-[1.03]"
        />
      </div>
      <div className="px-1 pb-2 md:px-2 md:pb-0">
        <p className="font-mono text-xs font-semibold tracking-[0.22em] text-brand-deep uppercase">
          {String(index + 1).padStart(2, "0")}
        </p>
        <h3 className="mt-3 font-display text-2xl font-semibold tracking-wide text-steel md:text-[1.85rem]">
          {service.title}
        </h3>
        <div className="industrial-rule" />
        <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground md:text-base">
          {service.copy}
        </p>
        <ul className="mt-5 space-y-2.5 text-sm text-steel">
          {service.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand"
                aria-hidden
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <a
          href={`/?service=${service.quoteValue}#bao-gia`}
          className="mt-7 inline-flex h-11 items-center justify-center bg-brand px-5 text-sm font-semibold tracking-wide text-white transition hover:bg-brand-deep"
        >
          Nhận báo giá dịch vụ này
        </a>
      </div>
    </article>
  );
}

export function Services() {
  const headingRef = useReveal<HTMLDivElement>();

  return (
    <section id="dich-vu" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div ref={headingRef} className="reveal max-w-2xl">
          <p className="section-kicker">Dịch vụ trọng tâm</p>
          <h2 className="section-title">
            Ba năng lực kỹ thuật của Thạch Bích
          </h2>
          <div className="industrial-rule" />
          <p className="mt-5 text-muted-foreground md:text-[1.02rem]">
            Tập trung đúng nhu cầu nhà máy: tự động hóa vận hành, gia công chính
            xác và đồ gá chuyên dụng.
          </p>
        </div>

        <div className="mt-12 flex flex-col gap-6 md:mt-16 md:gap-8">
          {services.map((service, index) => (
            <ServiceBlock key={service.id} service={service} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
