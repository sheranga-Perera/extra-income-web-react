import { FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { createReport, reportReasonLabels, type ReportReason, type ReportTargetType } from '../api/reports';
import { useI18n } from '../context/I18nContext';
import Notice from './Notice';

interface ReportButtonProps {
  targetType: ReportTargetType;
  targetId: string;
  /** Shown in the dialog title, e.g. the job title or person's name. */
  targetName?: string | null;
}

const MAX_DETAILS = 1000;

export default function ReportButton({ targetType, targetId, targetName }: ReportButtonProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reported, setReported] = useState(false);
  const dialogId = `report-${targetType}-${targetId}`;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setError(null);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason) {
      setError(t('Choose a reason.'));
      return;
    }
    if (reason === 'OTHER' && !details.trim()) {
      setError(t('Please describe the problem.'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createReport({ targetType, targetId, reason, details: details.trim() || undefined });
      setReported(true);
      setOpen(false);
      setReason('');
      setDetails('');
    } catch (err) {
      setError(t(err instanceof Error ? err.message : 'Failed to send report.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (reported) {
    return <Badge variant="secondary" role="status">{t('Reported — thank you')}</Badge>;
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" type="button">{t('Report')}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="break-words">
              {targetName ? t('Report "{name}"', { name: targetName }) : t('Report')}
            </DialogTitle>
            <DialogDescription>
              {t('Reports go to our moderators. The person you report is not told who reported them.')}
            </DialogDescription>
          </DialogHeader>
          {error && <Notice error>{error}</Notice>}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${dialogId}-reason`}>{t('Reason')}</FieldLabel>
              <NativeSelect
                id={`${dialogId}-reason`}
                className="w-full"
                value={reason}
                onChange={(event) => setReason(event.target.value as ReportReason)}
              >
                <NativeSelectOption value="">{t('Select')}</NativeSelectOption>
                {(Object.keys(reportReasonLabels) as ReportReason[]).map((key) => (
                  <NativeSelectOption key={key} value={key}>{t(reportReasonLabels[key])}</NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor={`${dialogId}-details`}>
                {reason === 'OTHER' ? t('Details') : t('Details (optional)')}
              </FieldLabel>
              <Textarea
                id={`${dialogId}-details`}
                rows={4}
                maxLength={MAX_DETAILS}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" type="button">{t('Cancel')}</Button>
            </DialogClose>
            <Button type="submit" disabled={submitting}>
              {submitting ? t('Sending...') : t('Send report')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
