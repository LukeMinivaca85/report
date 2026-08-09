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
  const steps = [
    {
      title: "1. You tell us what happened",
      body: "Choose one or more categories, decide whether to stay anonymous, and describe the concern in your own words. You can add evidence, but you should never put yourself at risk to get it."
    },
    {
      title: "2. You receive private access details",
      body: "After submitting, you get a random Case ID and a separate access key. Save both. The access key is not stored in plain text, and it is the only way to return to an anonymous report."
    },
    {
      title: "3. A human team reviews risk first",
      body: "Reports are reviewed for immediate safety concerns, safeguarding needs, possible retaliation risk, and whether protective measures may be needed. Child safety concerns are automatically marked critical for urgent human review."
    },
    {
      title: "4. Evidence and context are preserved",
      body: "The team keeps report messages, uploaded files, status changes, internal notes, and audit history separated. Internal notes are never shown to the reporter."
    },
    {
      title: "5. The matter is investigated fairly",
      body: "A report is an allegation, not a determination of guilt. The process is designed to take concerns seriously while preserving confidentiality, dignity, and due process for everyone involved."
    },
    {
      title: "6. You can check progress and reply",
      body: "Use Track my report to see status updates and respond to questions from the investigation team without revealing your identity if you reported anonymously."
    }
  ];

  return (
    <PageShell>
      <RouteTitle subtitle="A simple, private process for raising concerns and following what happens next.">
        How it works
      </RouteTitle>
      <Card>
        <p className="text-lg leading-8">
          Lukintosh SpeakUp is designed for moments when something feels wrong and you need a safe place to say it. You do not need perfect wording, a complete timeline, or proof before submitting a concern.
        </p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {steps.map((step) => (
          <Card key={step.title} className="shadow-none">
            <h2 className="text-xl font-semibold">{step.title}</h2>
            <p className="mt-3 leading-7 text-muted-foreground">{step.body}</p>
          </Card>
        ))}
      </div>
      <Card className="border-accent shadow-none">
        <h2 className="text-xl font-semibold">What SpeakUp is not</h2>
        <p className="mt-3 leading-7 text-muted-foreground">
          SpeakUp is not an emergency service, a public authority, or an automatic judgment system. If someone is in immediate danger, contact local emergency services or trusted local support first.
        </p>
      </Card>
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
