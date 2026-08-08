import { sendReporterMessage, trackCase } from "@/api/client";
import { RouteTitle } from "@/components/router";
import { Badge, Button, Card, Field, Input, PageShell, Textarea } from "@/components/ui";
import type { ReporterCase } from "@/types/report";
import { useState } from "react";

export function Track() {
  const [caseId, setCaseId] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [caseData, setCaseData] = useState<ReporterCase | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setError("");
    try {
      setCaseData(await trackCase(caseId.trim().toUpperCase(), accessKey.trim().toUpperCase()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The case could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (!caseData) return;
    setBusy(true);
    try {
      setCaseData(await sendReporterMessage(caseData.report.case_id, accessKey.trim().toUpperCase(), message));
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <RouteTitle subtitle="Use your Case ID and access key. We do not reveal confidential information about other people.">
        Track my report
      </RouteTitle>
      <Card className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Case ID"><Input value={caseId} onChange={(event) => setCaseId(event.target.value)} placeholder="LKNT-2026-8F39A2" /></Field>
          <Field label="Access key"><Input value={accessKey} onChange={(event) => setAccessKey(event.target.value)} placeholder="XXXX-XXXX-XXXX" /></Field>
        </div>
        <Button onClick={load} disabled={busy}>{busy ? "Checking..." : "Open case"}</Button>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </Card>
      {caseData ? (
        <Card className="grid gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-sm text-muted-foreground">Case ID</p><h2 className="text-2xl font-bold">{caseData.report.case_id}</h2></div>
            <Badge tone={caseData.report.priority === "CRITICAL" ? "critical" : "neutral"}>{caseData.report.status}</Badge>
          </div>
          <section>
            <h3 className="font-semibold">Timeline</h3>
            <ol className="mt-3 grid gap-2">
              {caseData.timeline.map((item) => <li key={item.id} className="rounded-lg border border-border p-3">{item.status} <span className="text-muted-foreground">{new Date(item.created_at).toLocaleString()}</span></li>)}
            </ol>
          </section>
          <section className="grid gap-3">
            <h3 className="font-semibold">Messages</h3>
            {caseData.messages.map((item) => <article key={item.id} className="rounded-lg border border-border p-3"><p className="text-xs uppercase text-muted-foreground">{item.sender_type}</p><p className="whitespace-pre-wrap">{item.body}</p></article>)}
            <Field label="Reply"><Textarea value={message} onChange={(event) => setMessage(event.target.value)} /></Field>
            <Button onClick={send} disabled={busy || !message.trim()}>Send reply</Button>
          </section>
        </Card>
      ) : null}
    </PageShell>
  );
}
