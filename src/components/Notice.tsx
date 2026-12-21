import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';

/** Inline status message: blue for info/success, red for errors. */
export default function Notice({ error = false, children }: { error?: boolean; children: ReactNode }) {
  return (
    <Alert
      variant={error ? 'destructive' : 'default'}
      className={error ? 'border-red-200 bg-red-50' : 'border-sky-200 bg-sky-50 text-sky-900'}
    >
      <AlertDescription className={error ? 'text-red-800' : 'text-sky-900'}>{children}</AlertDescription>
    </Alert>
  );
}
