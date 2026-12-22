import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Friendly "nothing here" block with an icon. */
export default function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-white/70 px-5 py-10 text-center">
      <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mb-0 text-base font-semibold">{title}</h3>
      {children && <p className="max-w-sm text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}
