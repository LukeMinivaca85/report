import type { AdminReportDetail, AdminReportListItem, ReporterCase, ReportDraft, SubmitSuccess } from "@/types/report";

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "The request could not be completed.");
  }
  return data as T;
}

export async function submitReport(draft: ReportDraft): Promise<SubmitSuccess> {
  const form = new FormData();
  form.set("payload", JSON.stringify({ ...draft, evidence: undefined }));
  for (const file of draft.evidence) form.append("evidence", file);
  return parseJson<SubmitSuccess>(await fetch("/api/reports", { method: "POST", body: form }));
}

export async function trackCase(caseId: string, accessKey: string): Promise<ReporterCase> {
  return parseJson<ReporterCase>(
    await fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ caseId, accessKey })
    })
  );
}

export async function sendReporterMessage(caseId: string, accessKey: string, body: string): Promise<ReporterCase> {
  return parseJson<ReporterCase>(
    await fetch(`/api/case/${encodeURIComponent(caseId)}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accessKey, body })
    })
  );
}

function authHeaders(token: string) {
  return { authorization: `Bearer ${token}`, "content-type": "application/json" };
}

export async function listAdminReports(token: string, query = "") {
  return parseJson<{ reports: AdminReportListItem[] }>(
    await fetch(`/api/admin/reports${query}`, { headers: { authorization: `Bearer ${token}` } })
  );
}

export async function getAdminReport(token: string, id: string) {
  return parseJson<{ report: AdminReportDetail }>(
    await fetch(`/api/admin/reports/${id}`, { headers: { authorization: `Bearer ${token}` } })
  );
}

export async function addAdminMessage(token: string, id: string, body: string) {
  return parseJson<{ ok: true }>(
    await fetch(`/api/admin/reports/${id}/messages`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ body }) })
  );
}

export async function addInternalNote(token: string, id: string, body: string) {
  return parseJson<{ ok: true }>(
    await fetch(`/api/admin/reports/${id}/notes`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ body }) })
  );
}

export async function updateStatus(token: string, id: string, status: string, reason: string) {
  return parseJson<{ ok: true }>(
    await fetch(`/api/admin/reports/${id}/status`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ status, reason }) })
  );
}

export async function updatePriority(token: string, id: string, priority: string, reason: string) {
  return parseJson<{ ok: true }>(
    await fetch(`/api/admin/reports/${id}/priority`, { method: "POST", headers: authHeaders(token), body: JSON.stringify({ priority, reason }) })
  );
}

export async function getAttachmentUrl(token: string, id: string, attachmentId: string) {
  return parseJson<{ url: string }>(
    await fetch(`/api/admin/reports/${id}/attachments?attachmentId=${encodeURIComponent(attachmentId)}`, {
      headers: { authorization: `Bearer ${token}` }
    })
  );
}
