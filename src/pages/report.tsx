import { reportCategories } from "../../lib/domain";
import { allowedUploadTypes, maxUploadBytes, reportPayloadSchema } from "../../lib/validation";
import { submitReport } from "@/api/client";
import { Link, navigate, RouteTitle } from "@/components/router";
import { Badge, Button, Card, Field, Input, PageShell, SecondaryButton, Textarea } from "@/components/ui";
import { clearDraft, emptyDraft, loadDraft, saveDraft } from "@/state/report-draft";
import type { ReportDraft } from "@/types/report";
import { useEffect, useMemo, useState } from "react";

const steps = ["/report", "/report/identity", "/report/details", "/report/risk", "/report/evidence", "/report/review"];

export function ReportWizard({ path }: { path: string }) {
  const [draft, setDraft] = useState<ReportDraft>(() => loadDraft());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const step = Math.max(0, steps.indexOf(path));

  useEffect(() => saveDraft(draft), [draft]);

  function update(patch: Partial<ReportDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function next() {
    navigate(steps[Math.min(step + 1, steps.length - 1)]);
  }

  function back() {
    navigate(steps[Math.max(step - 1, 0)]);
  }

  async function finish() {
    setBusy(true);
    setError("");
    const parsed = reportPayloadSchema.safeParse(draft);
    if (!parsed.success) {
      setBusy(false);
      setError("Please review the report before submitting. The description must be at least 20 characters and consent is required.");
      return;
    }
    try {
      const result = await submitReport(draft);
      clearDraft();
      sessionStorage.setItem("speakup:success", JSON.stringify(result));
      navigate("/report/success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The report could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <RouteTitle subtitle="You do not need to identify yourself to submit a report. Move at your own pace.">
        Submit a report
      </RouteTitle>
      <div className="flex gap-2" aria-label="Report progress">
        {steps.map((item, index) => <span key={item} className={`h-2 flex-1 rounded-full ${index <= step ? "bg-accent" : "bg-muted"}`} />)}
      </div>
      <Card>
        {step === 0 ? <Categories draft={draft} update={update} /> : null}
        {step === 1 ? <Identity draft={draft} update={update} /> : null}
        {step === 2 ? <Details draft={draft} update={update} /> : null}
        {step === 3 ? <Risk draft={draft} update={update} /> : null}
        {step === 4 ? <Evidence draft={draft} update={update} /> : null}
        {step === 5 ? <Review draft={draft} update={update} /> : null}
        {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive p-3 text-sm text-destructive">{error}</p> : null}
        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <SecondaryButton type="button" onClick={back} disabled={step === 0}>Back</SecondaryButton>
          {step < 5 ? <Button type="button" onClick={next}>Continue</Button> : <Button type="button" onClick={finish} disabled={busy}>{busy ? "Submitting..." : "Submit report securely"}</Button>}
        </div>
      </Card>
    </PageShell>
  );
}

function Categories({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">What would you like to report?</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {reportCategories.map((category) => (
          <label key={category} className="flex items-center gap-3 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              checked={draft.categories.includes(category)}
              onChange={(event) => update({ categories: event.target.checked ? [...draft.categories, category] : draft.categories.filter((item) => item !== category) })}
            />
            <span>{category}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function Identity({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">Identity</h2>
      <p className="text-muted-foreground">You do not need to identify yourself to submit a report.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["anonymous", "identified"] as const).map((mode) => (
          <button key={mode} type="button" className={`rounded-lg border p-4 text-left ${draft.identityMode === mode ? "border-accent bg-accent/10" : "border-border"}`} onClick={() => update({ identityMode: mode })}>
            {mode === "anonymous" ? "Report anonymously" : "Share my identity"}
          </button>
        ))}
      </div>
      {draft.identityMode === "identified" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><Input value={draft.reporterName} onChange={(event) => update({ reporterName: event.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={draft.reporterEmail} onChange={(event) => update({ reporterEmail: event.target.value })} /></Field>
          <Field label="Phone optional"><Input value={draft.reporterPhone} onChange={(event) => update({ reporterPhone: event.target.value })} /></Field>
        </div>
      ) : null}
    </div>
  );
}

function Details({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  return (
    <div className="grid gap-4">
      <h2 className="text-2xl font-semibold">What happened?</h2>
      <Field label="What happened?"><Textarea value={draft.whatHappened} onChange={(event) => update({ whatHappened: event.target.value })} /></Field>
      <Field label="When did it happen?"><Input value={draft.happenedAt} onChange={(event) => update({ happenedAt: event.target.value })} /></Field>
      <Field label="Where did it happen?"><Input value={draft.location} onChange={(event) => update({ location: event.target.value })} /></Field>
      <Field label="Who was involved?"><Textarea value={draft.involvedPeople} onChange={(event) => update({ involvedPeople: event.target.value })} /></Field>
      <Field label="Were there witnesses?"><Textarea value={draft.witnesses} onChange={(event) => update({ witnesses: event.target.value })} /></Field>
      <Choice label="Is this still happening?" value={draft.ongoing} onChange={(ongoing) => update({ ongoing })} />
      <Choice label="Is anyone currently at risk?" value={draft.currentRisk} onChange={(currentRisk) => update({ currentRisk })} />
    </div>
  );
}

function Choice({ label, value, onChange }: { label: string; value: ReportDraft["ongoing"]; onChange: (value: ReportDraft["ongoing"]) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(["Yes", "No", "I'm not sure"] as const).map((option) => <button key={option} type="button" className={`rounded-lg border px-4 py-2 ${value === option ? "border-accent bg-accent/10" : "border-border"}`} onClick={() => onChange(option)}>{option}</button>)}
      </div>
    </fieldset>
  );
}

function Risk({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Choice label="Is someone in immediate danger?" value={draft.immediateDanger} onChange={(immediateDanger) => update({ immediateDanger })} />
      {draft.immediateDanger === "Yes" ? <Card className="border-destructive shadow-none"><strong>Contact local emergency services now if it is safe to do so.</strong><p className="text-muted-foreground">Also consider contacting trusted people nearby. You can still submit this report.</p></Card> : null}
      {draft.categories.includes("Child safety concern") ? <Card className="border-destructive shadow-none"><Badge tone="critical">Safeguarding</Badge><p className="mt-3">Possible risk to children or adolescents must be handled under applicable legal obligations and specific safeguarding procedures. The platform does not automate legal decisions.</p></Card> : null}
    </div>
  );
}

function Evidence({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  const [fileError, setFileError] = useState("");
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">Evidence</h2>
      <p className="text-muted-foreground">Do not put yourself at risk to obtain evidence. Uploads are optional.</p>
      <Input
        type="file"
        multiple
        onChange={(event) => {
          const files = [...(event.target.files || [])];
          const invalid = files.find((file) => !allowedUploadTypes.has(file.type) || file.size > maxUploadBytes);
          if (invalid) {
            setFileError("Only allowed image, PDF, document, video and audio files up to 25 MB can be uploaded.");
            return;
          }
          setFileError("");
          update({ evidence: files });
        }}
      />
      {fileError ? <p className="text-sm text-destructive">{fileError}</p> : null}
      {draft.evidence.length ? <p className="text-sm text-muted-foreground">{draft.evidence.length} file(s) selected.</p> : null}
    </div>
  );
}

function Review({ draft, update }: { draft: ReportDraft; update: (patch: Partial<ReportDraft>) => void }) {
  const possiblePriority = useMemo(() => draft.categories.includes("Child safety concern") || draft.immediateDanger === "Yes", [draft]);
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">Review</h2>
      {possiblePriority ? <Badge tone="critical">Possible high-priority case for human assessment</Badge> : null}
      <dl className="grid gap-3 text-sm">
        <div><dt className="font-semibold">Categories</dt><dd>{draft.categories.join(", ") || "Not selected"}</dd></div>
        <div><dt className="font-semibold">Identity</dt><dd>{draft.identityMode === "anonymous" ? "Anonymous" : "Identified"}</dd></div>
        <div><dt className="font-semibold">Description</dt><dd className="whitespace-pre-wrap">{draft.whatHappened || "Not provided"}</dd></div>
        <div><dt className="font-semibold">Immediate danger</dt><dd>{draft.immediateDanger}</dd></div>
        <div><dt className="font-semibold">Evidence</dt><dd>{draft.evidence.length} file(s)</dd></div>
      </dl>
      <label className="flex items-start gap-3 rounded-lg border border-border p-3">
        <input type="checkbox" checked={draft.consentToProcess} onChange={(event) => update({ consentToProcess: event.target.checked })} />
        <span>I understand Lukintosh SpeakUp will process this report for safety, compliance, investigation and safeguarding purposes.</span>
      </label>
    </div>
  );
}

export function ReportSuccess() {
  const [data] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("speakup:success") || "null") as { caseId: string; accessKey: string } | null; } catch { return null; }
  });
  return (
    <PageShell>
      <RouteTitle subtitle="Save this information. You will need it to access your report later.">
        Report submitted securely
      </RouteTitle>
      <Card>
        {data ? (
          <div className="grid gap-4">
            <div><p className="text-sm text-muted-foreground">Case ID</p><p className="text-2xl font-bold">{data.caseId}</p></div>
            <div><p className="text-sm text-muted-foreground">Access key</p><p className="text-2xl font-bold">{data.accessKey}</p></div>
            <Link href="/track" className="font-semibold text-accent">Track this report</Link>
          </div>
        ) : <p>For your privacy, report credentials are only shown immediately after submission.</p>}
      </Card>
    </PageShell>
  );
}

export function ResetDraftButton() {
  return <SecondaryButton onClick={() => { clearDraft(); saveDraft(emptyDraft); navigate("/report"); }}>Start over</SecondaryButton>;
}
