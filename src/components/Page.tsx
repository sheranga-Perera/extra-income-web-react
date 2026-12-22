import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 ${className}`}>{children}</main>;
}

export function PageHeader({ title, description, aside }: { title: ReactNode; description?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {aside && <div className="text-sm font-medium text-muted-foreground">{aside}</div>}
    </div>
  );
}

/** A small label over a value (job meta, application details). */
export function Meta({ label, icon: Icon, children }: { label: ReactNode; icon?: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="flex items-center gap-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {Icon && <Icon className="size-3.5 text-amber-600" aria-hidden="true" />}
        {label}
      </span>
      <span className="text-sm break-words">{children}</span>
    </div>
  );
}

export function MetaGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">{children}</div>;
}

/** Centered card for "log in first" / "not for your role" states. */
export function GateCard({ title, message, children }: { title: ReactNode; message: ReactNode; children?: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-muted-foreground">{message}</p>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </main>
  );
}
