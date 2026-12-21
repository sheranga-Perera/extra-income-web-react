import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { fetchMyReports, reportReasonLabels, type ReportResponse } from '../api/reports';
import { useI18n } from '../context/I18nContext';
import Notice from './Notice';
import { Meta, MetaGrid } from './Page';

const statusLabels: Record<ReportResponse['status'], string> = {
  OPEN: 'Under review',
  RESOLVED: 'Action taken',
  DISMISSED: 'No action needed'
};

export default function MyReports() {
  const { t, formatDate } = useI18n();
  const [reports, setReports] = useState<ReportResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMyReports()
      .then(setReports)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load your reports.'));
  }, []);

  // Nothing reported yet: keep the profile page uncluttered.
  if (!error && (!reports || reports.length === 0)) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{t('My reports')}</h3>
      {error && <Notice error>{t(error)}</Notice>}
      <div className="flex flex-col gap-3">
        {reports?.map((report) => (
          <article key={report.id} className="flex flex-col gap-3 rounded-xl border bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-semibold">{report.targetLabel || t('No longer available')}</h4>
                <p className="text-sm text-muted-foreground">{t(reportReasonLabels[report.reason])}</p>
              </div>
              <Badge variant={report.status === 'OPEN' ? 'secondary' : 'outline'}>{t(statusLabels[report.status])}</Badge>
            </div>
            <MetaGrid>
              <Meta label={t('Reported')}>{formatDate(report.createdAt)}</Meta>
              {report.resolutionNote && <Meta label={t('Moderator note')}>{report.resolutionNote}</Meta>}
            </MetaGrid>
          </article>
        ))}
      </div>
    </section>
  );
}
