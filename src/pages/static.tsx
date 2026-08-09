import { Link, RouteTitle } from "@/components/router";
import { Badge, Card, PageShell } from "@/components/ui";

export function Home() {
  return (
    <PageShell>
      <section className="grid gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="flex flex-col gap-6">
          <RouteTitle subtitle="Everyone deserves to feel safe. If something happened, tell us. You can report anonymously.">
            Speak up. We&apos;re listening.
          </RouteTitle>
          <div className="flex flex-wrap gap-3">
            <Link href="/report" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Submit a report</Link>
            <Link href="/track" className="rounded-lg border border-border px-5 py-3 text-sm font-semibold">Track my report</Link>
          </div>
          <Card className="shadow-none">
            <strong>If you are in immediate danger, contact local emergency services.</strong>
            <p className="mt-2 text-muted-foreground">Lukintosh SpeakUp is not an emergency service and does not replace police, medical services, or public authorities.</p>
          </Card>
        </div>
        <Card className="bg-muted/50">
          <div className="flex flex-col gap-5">
            <Badge tone="safe">No retaliation</Badge>
            <p className="text-2xl font-semibold">No title, position, performance or importance to Lukintosh will ever justify ignoring an allegation of abuse.</p>
            <p className="text-muted-foreground">A report is an allegation, not a determination of guilt. Reports move through risk assessment, protective measures when necessary, evidence preservation, investigation, findings, and appropriate action.</p>
          </div>
        </Card>
      </section>
    </PageShell>
  );
}

export function Privacy() {
  return (
    <PageShell>
      <RouteTitle subtitle="SpeakUp minimizes data collection and keeps report content out of marketing, analytics and ordinary logs.">
        Privacy
      </RouteTitle>
      <Card><p>Anonymous reports do not require name, email or phone. Evidence is stored privately, access keys are hashed, and attachments are opened through short-lived signed URLs by authorized staff only.</p></Card>
    </PageShell>
  );
}

export function HowItWorks() {
  return (
    <PageShell>
      <RouteTitle subtitle="Report -> Risk assessment -> Protective measures when necessary -> Evidence preservation -> Investigation -> Findings -> Appropriate action.">
        How it works
      </RouteTitle>
      <Card><p>The form is designed for people under stress: choose categories, decide whether to identify yourself, explain what happened, add optional evidence, review, and save your Case ID and access key.</p></Card>
    </PageShell>
  );
}

export function AntiRetaliation() {
  return (
    <PageShell>
      <RouteTitle>No retaliation</RouteTitle>
      <Card><p>Lukintosh prohibits retaliation against anyone who reports a concern in good faith or participates in an investigation.</p></Card>
    </PageShell>
  );
}

export function EmergencyHelp() {
  return (
    <PageShell>
      <RouteTitle subtitle="Lukintosh SpeakUp is not an emergency service.">
        Emergency help
      </RouteTitle>
      <Card>
        <p>
          If you are in immediate danger, contact the emergency number, medical services, police, fire service, safeguarding authority, or trusted local support available where you are.
        </p>
        <p className="mt-3 text-muted-foreground">
          If calling is unsafe, move to a safer place if possible and contact someone nearby who can help. You can still submit a SpeakUp report after immediate safety needs are addressed.
        </p>
      </Card>
    </PageShell>
  );
}
