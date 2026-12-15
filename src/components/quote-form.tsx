"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ZaloLink } from "@/components/zalo-link";
import type { SiteContact, SiteQuoteOption } from "@/lib/content/types";
import { useReveal } from "@/hooks/use-reveal";
import { cn } from "@/lib/utils";

type FormStatus = "idle" | "submitting" | "success" | "error";

type FormState = {
  name: string;
  company: string;
  contact: string;
  service: string;
  message: string;
};

const emptyForm: FormState = {
  name: "",
  company: "",
  contact: "",
  service: "",
  message: "",
};

export function QuoteForm({
  contact,
  quoteOptions,
  quoteIntro,
}: {
  contact: SiteContact;
  quoteOptions: SiteQuoteOption[];
  quoteIntro: string;
}) {
  const ref = useReveal<HTMLDivElement>();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const optionValues = useMemo(
    () => new Set(quoteOptions.map((o) => o.value)),
    [quoteOptions],
  );

  useEffect(() => {
    const applyServiceFromUrl = () => {
      const value =
        new URLSearchParams(window.location.search).get("service") ?? "";
      if (!optionValues.has(value)) return;
      setStatus("idle");
      setForm((prev) => ({ ...prev, service: value }));
    };

    applyServiceFromUrl();
    window.addEventListener("hashchange", applyServiceFromUrl);
    window.addEventListener("popstate", applyServiceFromUrl);
    return () => {
      window.removeEventListener("hashchange", applyServiceFromUrl);
      window.removeEventListener("popstate", applyServiceFromUrl);
    };
  }, [optionValues]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!form.name.trim() || !form.company.trim() || !form.contact.trim()) {
      setStatus("error");
      setErrorMessage(
        "Vui lòng điền họ tên, công ty và số điện thoại hoặc email.",
      );
      return;
    }
    if (!form.service) {
      setStatus("error");
      setErrorMessage("Vui lòng chọn giải pháp bạn quan tâm.");
      return;
    }

    setStatus("submitting");

    try {
      await new Promise((resolve, reject) => {
        window.setTimeout(() => {
          if (form.message.toLowerCase().includes("lỗi")) {
            reject(new Error("mock"));
            return;
          }
          resolve(true);
        }, 900);
      });
      setStatus("success");
      setForm(emptyForm);
    } catch {
      setStatus("error");
      setErrorMessage(
        "Không gửi được yêu cầu lúc này. Vui lòng thử lại hoặc gọi trực tiếp hotline.",
      );
    }
  }

  return (
    <section id="bao-gia" className="relative bg-card py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div ref={ref} className="reveal max-w-md">
            <p className="section-kicker">Yêu cầu báo giá</p>
            <h2 className="section-title">
              Nhận tư vấn kỹ thuật cho dự án của bạn
            </h2>
            <div className="industrial-rule" />
            <p className="mt-5 text-muted-foreground">{quoteIntro}</p>
            <dl className="mt-8 space-y-4 text-sm text-steel">
              <div>
                <dt className="text-muted-foreground">Điện thoại</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tracking-wide">
                  <a
                    href={`tel:${contact.phoneTel}`}
                    className="transition hover:text-brand-deep"
                  >
                    {contact.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="mt-0.5 font-medium">
                  <a
                    href={`mailto:${contact.email}`}
                    className="transition hover:text-brand-deep"
                  >
                    {contact.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{contact.zaloLabel}</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tracking-wide">
                  <ZaloLink
                    contact={contact}
                    className="transition hover:text-brand-deep"
                  >
                    {contact.zaloPhone}
                  </ZaloLink>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Địa chỉ</dt>
                <dd className="mt-0.5 font-medium leading-relaxed">
                  {contact.address}
                </dd>
              </div>
            </dl>
          </div>

          <div className="border border-border bg-background p-6 md:p-8">
            {status === "success" ? (
              <div
                className="flex min-h-[22rem] flex-col justify-center"
                role="status"
                aria-live="polite"
              >
                <p className="font-display text-2xl font-semibold text-steel">
                  Đã nhận yêu cầu báo giá
                </p>
                <p className="mt-3 max-w-md text-muted-foreground">
                  Cảm ơn bạn. Đây là bản xem thử — yêu cầu được ghi nhận trên
                  trình duyệt. Trong môi trường thật, chúng tôi sẽ liên hệ lại
                  sớm.
                </p>
                <Button
                  type="button"
                  className="mt-8 h-11 w-fit rounded-none bg-steel px-6 text-primary-foreground hover:bg-steel-deep"
                  onClick={() => setStatus("idle")}
                >
                  Gửi yêu cầu khác
                </Button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Họ và tên</Label>
                    <Input
                      id="name"
                      name="name"
                      autoComplete="name"
                      placeholder="Nguyễn Văn A"
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="h-11 rounded-none bg-card"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company">Công ty</Label>
                    <Input
                      id="company"
                      name="company"
                      autoComplete="organization"
                      placeholder="Công ty ABC"
                      value={form.company}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          company: e.target.value,
                        }))
                      }
                      className="h-11 rounded-none bg-card"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact">Số điện thoại hoặc email</Label>
                  <Input
                    id="contact"
                    name="contact"
                    autoComplete="tel"
                    placeholder="0901 234 567 hoặc email@congty.vn"
                    value={form.contact}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, contact: e.target.value }))
                    }
                    className="h-11 rounded-none bg-card"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="service">Dịch vụ / Giải pháp quan tâm</Label>
                  <select
                    id="service"
                    name="service"
                    value={form.service}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        service: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-none border border-input bg-card px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    required
                  >
                    <option value="" disabled>
                      Chọn một giải pháp
                    </option>
                    {quoteOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Nội dung yêu cầu</Label>
                  <Textarea
                    id="message"
                    name="message"
                    rows={4}
                    placeholder="Mô tả ngắn về hạng mục, số lượng hoặc tiến độ mong muốn…"
                    value={form.message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    className="rounded-none bg-card"
                  />
                </div>

                {status === "error" && errorMessage ? (
                  <p
                    className="border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                    role="alert"
                  >
                    {errorMessage}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  disabled={status === "submitting"}
                  className={cn(
                    "h-11 w-full rounded-none bg-brand text-white hover:bg-brand-deep sm:w-auto sm:px-8",
                    status === "submitting" && "opacity-80",
                  )}
                >
                  {status === "submitting"
                    ? "Đang gửi…"
                    : "Gửi yêu cầu báo giá"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
