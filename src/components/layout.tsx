import { Link } from "@/components/router";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 font-bold">
            <ShieldCheck aria-hidden="true" />
            <span>Lukintosh SpeakUp</span>
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/report" className="rounded-lg px-3 py-2 hover:bg-muted">Submit</Link>
            <Link href="/track" className="rounded-lg px-3 py-2 hover:bg-muted">Track</Link>
            <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-muted">Admin</Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className="mt-12 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 lg:px-8">
          <p>Lukintosh SpeakUp is designed to help people safely raise concerns and report misconduct.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/how-it-works">How it works</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/anti-retaliation">Anti-retaliation</Link>
            <Link href="/emergency-help">Emergency help</Link>
            <a href="https://lukintosh.com" rel="noreferrer">Lukintosh</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
