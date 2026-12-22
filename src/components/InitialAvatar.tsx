import { cn } from '@/lib/utils';

const palettes = [
  'bg-amber-100 text-amber-800',
  'bg-sky-100 text-sky-800',
  'bg-emerald-100 text-emerald-800',
  'bg-violet-100 text-violet-800',
  'bg-rose-100 text-rose-800',
  'bg-teal-100 text-teal-800'
];

/** Rounded square with a name's initial; the colour is stable per name. */
export default function InitialAvatar({ name, className }: { name?: string | null; className?: string }) {
  const text = (name ?? '').trim();
  const hash = [...text].reduce((sum, ch) => sum + ch.codePointAt(0)!, 0);
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold', palettes[hash % palettes.length], className)}
    >
      {[...text][0]?.toUpperCase() || '?'}
    </span>
  );
}
