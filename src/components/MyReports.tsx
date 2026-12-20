import { useEffect, useState } from 'react';
import { fetchMyReports, reportReasonLabels, type ReportResponse } from '../api/reports';
import { useI18n } from '../context/I18nContext';

const statusLabels: Record<ReportResponse['status'], string> = {
  OPEN: 'Under review',
  RESOLVED: 'Action taken',
  DISMISSED: 'No action needed'
};

export default function MyReports() {
  const { t } = useI18n();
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
    <section className="profile-section">
      <h3>{t('My reports')}</h3>
      {error && <div className="notice notice--error">{t(error)}</div>}
      <div className="applications-list">
        {reports?.map((report) => (
          <article key={report.id} className="application-row">
            <div>
              <h4>{report.targetLabel || t('No longer available')}</h4>
              <p>{t(reportReasonLabels[report.reason])}</p>
            </div>
            <div>
              <span className="job-meta__label">{t('Status')}</span>
              <span>{t(statusLabels[report.status])}</span>
            </div>
            <div>
              <span className="job-meta__label">{t('Reported')}</span>
              <span>{new Date(report.createdAt).toLocaleDateString('en-LK', { dateStyle: 'medium' })}</span>
            </div>
            {report.resolutionNote && (
              <div>
                <span className="job-meta__label">{t('Moderator note')}</span>
                <span>{report.resolutionNote}</span>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
