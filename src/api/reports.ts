import { apiRequest } from './http';

export type ReportTargetType = 'JOB' | 'COMPANY' | 'INDIVIDUAL' | 'APPLICATION';
export type ReportReason = 'SCAM_OR_FRAUD' | 'FAKE_JOB' | 'INAPPROPRIATE_CONTENT' | 'HARASSMENT' | 'SPAM' | 'OTHER';

export interface ReportResponse {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string | null;
  reason: ReportReason;
  details: string | null;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export function createReport(payload: {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details?: string;
}): Promise<ReportResponse> {
  return apiRequest('/reports', { method: 'POST', body: JSON.stringify(payload) });
}

export function fetchMyReports(): Promise<ReportResponse[]> {
  return apiRequest('/reports/me');
}

// English labels double as translation keys (see context/translations.ts).
export const reportReasonLabels: Record<ReportReason, string> = {
  SCAM_OR_FRAUD: 'Scam or fraud',
  FAKE_JOB: 'Fake job',
  INAPPROPRIATE_CONTENT: 'Inappropriate content',
  HARASSMENT: 'Harassment',
  SPAM: 'Spam',
  OTHER: 'Other'
};
