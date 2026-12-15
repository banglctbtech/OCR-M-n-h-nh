import { promises as dns } from "dns";

export type DnsCheckResult = {
  domain: string;
  spf: { ok: boolean; records: string[]; note: string };
  dmarc: { ok: boolean; records: string[]; note: string };
  checkedAt: string;
};

async function resolveTxtSafe(name: string): Promise<string[]> {
  try {
    const rows = await dns.resolveTxt(name);
    return rows.map((parts) => parts.join(""));
  } catch {
    return [];
  }
}

/** Public DNS health for email marketing — never returns secrets. */
export async function checkEmailDns(
  domain = "tbtechgroup.com",
): Promise<DnsCheckResult> {
  const spfRecords = (await resolveTxtSafe(domain)).filter((r) =>
    /v=spf1/i.test(r),
  );
  const dmarcRecords = await resolveTxtSafe(`_dmarc.${domain}`);

  return {
    domain,
    spf: {
      ok: spfRecords.length > 0,
      records: spfRecords,
      note: spfRecords.length
        ? "Đã có bản ghi SPF TXT"
        : "Chưa thấy SPF TXT — thêm v=spf1 theo hướng dẫn Systeme.io",
    },
    dmarc: {
      ok: dmarcRecords.some((r) => /v=DMARC1/i.test(r)),
      records: dmarcRecords,
      note: dmarcRecords.some((r) => /v=DMARC1/i.test(r))
        ? "Đã có _dmarc TXT"
        : "Chưa thấy _dmarc — thêm v=DMARC1; p=none; …",
    },
    checkedAt: new Date().toISOString(),
  };
}
