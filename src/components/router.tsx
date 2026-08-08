import type { AnchorHTMLAttributes, ReactNode } from "react";

export function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function Link({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      href={href}
      onClick={(event) => {
        if (!event.metaKey && !event.ctrlKey && href.startsWith("/")) {
          event.preventDefault();
          navigate(href);
        }
        onClick?.(event);
      }}
      {...props}
    />
  );
}

export function RouteTitle({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="max-w-3xl text-3xl font-bold tracking-normal sm:text-5xl">{children}</h1>
      {subtitle ? <p className="max-w-3xl text-lg leading-8 text-muted-foreground">{subtitle}</p> : null}
    </div>
  );
}
