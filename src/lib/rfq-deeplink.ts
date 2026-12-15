/**
 * Build an RFQ deep-link that lands on #contact and carries solution /
 * project context for the consultation form to pre-fill.
 */
export function buildRfqHref(opts?: {
  service?: string | null;
  project?: string | null;
  note?: string | null;
}): string {
  const params = new URLSearchParams();
  if (opts?.service?.trim()) params.set("service", opts.service.trim());
  if (opts?.project?.trim()) params.set("project", opts.project.trim());
  if (opts?.note?.trim()) params.set("note", opts.note.trim().slice(0, 280));
  const q = params.toString();
  return q ? `/?${q}#contact` : "#contact";
}

export function readRfqParams(search = ""): {
  service: string;
  project: string;
  note: string;
} {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  return {
    service: params.get("service")?.trim() ?? "",
    project: params.get("project")?.trim() ?? "",
    note: params.get("note")?.trim() ?? "",
  };
}
