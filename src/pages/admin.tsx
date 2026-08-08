import { addAdminMessage, addInternalNote, getAdminReport, getAttachmentUrl, listAdminReports, updatePriority, updateStatus } from "@/api/client";
import { Link, navigate, RouteTitle } from "@/components/router";
import { Badge, Button, Card, Field, Input, PageShell, SecondaryButton, Textarea } from "@/components/ui";
import type { AdminReportDetail, AdminReportListItem } from "@/types/report";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { priorities, statuses } from "../../lib/domain";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const authClient = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function signIn() {
    if (!authClient) {
      setError("Supabase public environment variables are missing.");
      return;
    }
    const { error: signInError } = await authClient.auth.signInWithPassword({ email, password });
    if (signInError) setError(signInError.message);
    else navigate("/admin/reports");
  }

  return (
    <PageShell>
      <RouteTitle subtitle="Authorized SpeakUp personnel only. Access is role-based and audited.">Admin</RouteTitle>
      <Card className="grid max-w-md gap-4">
        <Field label="Email"><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field label="Password"><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
        <Button onClick={signIn}>Sign in</Button>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </Card>
    </PageShell>
  );
}

async function getToken() {
  const { data } = await authClient!.auth.getSession();
  return data.session?.access_token || "";
}

export function AdminReports() {
  const [reports, setReports] = useState<AdminReportListItem[]>([]);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!authClient) return;
    getToken().then((token) => listAdminReports(token, filter).then((data) => setReports(data.reports)).catch((err) => setError(err.message)));
  }, [filter]);

  return (
    <PageShell>
      <RouteTitle subtitle="Reports are allegations for human assessment, not determinations of guilt.">Reports</RouteTitle>
      <div className="flex flex-wrap gap-2">
        <SecondaryButton onClick={() => setFilter("")}>All</SecondaryButton>
        <SecondaryButton onClick={() => setFilter("?priority=CRITICAL")}>Critical reports</SecondaryButton>
        <SecondaryButton onClick={() => setFilter("?status=NEW")}>New reports</SecondaryButton>
        <SecondaryButton onClick={() => setFilter("?status=INVESTIGATING")}>Under investigation</SecondaryButton>
        <SecondaryButton onClick={() => setFilter("?status=AWAITING_REPORTER")}>Awaiting response</SecondaryButton>
        <SecondaryButton onClick={() => setFilter("?status=RESOLVED")}>Resolved</SecondaryButton>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid gap-3">
        {reports.map((report) => (
          <Link key={report.id} href={`/admin/reports/${report.id}`} className="rounded-xl border border-border p-4 hover:bg-muted">
            <div className="flex flex-wrap justify-between gap-3">
              <strong>{report.case_id}</strong>
              <span className="flex gap-2"><Badge tone={report.priority === "CRITICAL" ? "critical" : report.priority === "HIGH" ? "high" : "neutral"}>{report.priority}</Badge><Badge>{report.status}</Badge></span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{report.categories.join(", ")} · {report.is_anonymous ? "anonymous" : "identified"}</p>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}

export function AdminReportDetailPage({ id }: { id: string }) {
  const [report, setReport] = useState<AdminReportDetail | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function reload() {
    const token = await getToken();
    setReport((await getAdminReport(token, id)).report);
  }

  useEffect(() => {
    if (!authClient) return;
    reload().catch((err) => setError(err.message));
  }, [id]);

  async function action(run: (token: string) => Promise<unknown>) {
    try {
      const token = await getToken();
      await run(token);
      await reload();
      setNote("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  if (!report) return <PageShell><RouteTitle>Report</RouteTitle><p>{error || "Loading..."}</p></PageShell>;

  return (
    <PageShell>
      <RouteTitle subtitle="Internal notes are separate from messages and never visible to reporters.">{report.case_id}</RouteTitle>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Card className="grid gap-4">
        <div className="flex flex-wrap gap-2"><Badge tone={report.priority === "CRITICAL" ? "critical" : "neutral"}>{report.priority}</Badge><Badge>{report.status}</Badge>{report.immediate_danger === "Yes" || report.current_risk === "Yes" ? <Badge tone="high">Risk assessment needed</Badge> : null}</div>
        <p className="whitespace-pre-wrap">{report.what_happened}</p>
        <p className="text-sm text-muted-foreground">{report.categories.join(", ")}</p>
        <div className="grid gap-2 text-sm">
          <p><strong>Where:</strong> {report.location || "Not provided"}</p>
          <p><strong>When:</strong> {report.happened_at || "Not provided"}</p>
          <p><strong>People mentioned:</strong> {report.involved_people || "Not provided"}</p>
          <p><strong>Witnesses:</strong> {report.witnesses || "Not provided"}</p>
        </div>
      </Card>
      <Card className="grid gap-3">
        <h2 className="text-xl font-semibold">Actions</h2>
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => <SecondaryButton key={status} onClick={() => action((token) => updateStatus(token, id, status, ""))}>{status}</SecondaryButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          {priorities.map((priority) => <SecondaryButton key={priority} onClick={() => action((token) => updatePriority(token, id, priority, "Manual human assessment"))}>{priority}</SecondaryButton>)}
        </div>
      </Card>
      <Card className="grid gap-3">
        <h2 className="text-xl font-semibold">Attachments</h2>
        {report.attachments.map((attachment) => <button key={attachment.id} className="text-left text-accent underline" onClick={() => action(async (token) => { window.open((await getAttachmentUrl(token, id, attachment.id)).url, "_blank", "noopener"); })}>{attachment.file_name}</button>)}
      </Card>
      <Card className="grid gap-3">
        <h2 className="text-xl font-semibold">Messages to reporter</h2>
        {report.messages.map((item) => <article key={item.id} className="rounded-lg border border-border p-3"><p className="text-xs uppercase text-muted-foreground">{item.sender_type}</p><p>{item.body}</p></article>)}
        <Field label="New reporter-visible message"><Textarea value={message} onChange={(event) => setMessage(event.target.value)} /></Field>
        <Button onClick={() => action((token) => addAdminMessage(token, id, message))}>Send message</Button>
      </Card>
      <Card className="grid gap-3">
        <h2 className="text-xl font-semibold">Internal investigation notes</h2>
        {report.internal_notes.map((item) => <article key={item.id} className="rounded-lg border border-border p-3"><p className="whitespace-pre-wrap">{item.body}</p></article>)}
        <Field label="New internal note"><Textarea value={note} onChange={(event) => setNote(event.target.value)} /></Field>
        <Button onClick={() => action((token) => addInternalNote(token, id, note))}>Add internal note</Button>
      </Card>
      <Card className="grid gap-2">
        <h2 className="text-xl font-semibold">Audit history</h2>
        {report.audit_logs.map((item) => <p key={item.id} className="text-sm">{item.action} · {new Date(item.created_at).toLocaleString()}</p>)}
      </Card>
    </PageShell>
  );
}
