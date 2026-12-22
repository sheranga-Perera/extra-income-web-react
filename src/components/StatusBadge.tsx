import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const tones = {
  sky: 'border-sky-200 bg-sky-50 text-sky-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  red: 'border-red-200 bg-red-50 text-red-700',
  grey: 'border-slate-200 bg-slate-100 text-slate-600'
};

// Application, report and ad statuses share one colour language.
const toneByStatus: Record<string, keyof typeof tones> = {
  SUBMITTED: 'sky',
  SHORTLISTED: 'amber',
  HIRED: 'green',
  APPLIED: 'green',
  REJECTED: 'red',
  WITHDRAWN: 'grey',
  OPEN: 'amber',
  RESOLVED: 'green',
  DISMISSED: 'grey'
};

/** Coloured pill for a status code; `label` is the already-translated text. */
export default function StatusBadge({ status, label, className }: { status: string; label: string; className?: string }) {
  return (
    <Badge variant="outline" data-status={status} className={cn(tones[toneByStatus[status] ?? 'grey'], className)}>
      {label}
    </Badge>
  );
}
