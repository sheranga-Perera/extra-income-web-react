import { FormEvent, useEffect, useRef, useState } from 'react';
import { createReport, reportReasonLabels, type ReportReason, type ReportTargetType } from '../api/reports';
import { useI18n } from '../context/I18nContext';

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
  const reasonRef = useRef<HTMLSelectElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogId = `report-${targetType}-${targetId}`;

  useEffect(() => {
    if (!open) {
      return;
    }
    reasonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setError(null);
    triggerRef.current?.focus();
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
    return <span className="job-tag" role="status">{t('Reported — thank you')}</span>;
  }

  return (
    <>
      <button ref={triggerRef} className="button button--ghost" type="button" onClick={() => setOpen(true)}>
        {t('Report')}
      </button>
      {open && (
        <div className="image-preview" role="dialog" aria-modal="true" aria-labelledby={`${dialogId}-title`}>
          <form className="image-preview__panel report-dialog" onSubmit={handleSubmit}>
            <div className="image-preview__header">
              <h3 id={`${dialogId}-title`}>{targetName ? t('Report "{name}"', { name: targetName }) : t('Report')}</h3>
            </div>
            <p className="report-dialog__hint">{t('Reports go to our moderators. The person you report is not told who reported them.')}</p>
            {error && <div className="notice notice--error">{error}</div>}
            <div className="field">
              <label htmlFor={`${dialogId}-reason`}>{t('Reason')}</label>
              <select
                id={`${dialogId}-reason`}
                ref={reasonRef}
                value={reason}
                onChange={(event) => setReason(event.target.value as ReportReason)}
              >
                <option value="">{t('Select')}</option>
                {(Object.keys(reportReasonLabels) as ReportReason[]).map((key) => (
                  <option key={key} value={key}>{t(reportReasonLabels[key])}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${dialogId}-details`}>
                {reason === 'OTHER' ? t('Details') : t('Details (optional)')}
              </label>
              <textarea
                id={`${dialogId}-details`}
                rows={4}
                maxLength={MAX_DETAILS}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
              />
            </div>
            <div className="profile-form__actions">
              <button className="button" type="submit" disabled={submitting}>
                {submitting ? t('Sending...') : t('Send report')}
              </button>
              <button className="button button--ghost" type="button" onClick={close}>{t('Cancel')}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
