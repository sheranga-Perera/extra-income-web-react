import { apiRequest, type PageResponse } from './http';

export type CvRequirement = 'REQUIRED' | 'OPTIONAL' | 'NOT_REQUIRED';

export interface JobPostPayload {
  title: string;
  description: string;
  category?: string;
  sector?: string;
  location?: string;
  hoursPerWeek?: number;
  hourlyRate?: number;
  contractType?: string;
  contractDuration: string;
  cvRequirement?: CvRequirement;
}

export interface JobPostResponse extends JobPostPayload {
  id: string;
  companyName: string;
  status: string;
  createdAt: string;
  applied?: boolean;
}

export interface JobApplicationResponse {
  id: string;
  jobId: string;
  status: string;
  createdAt: string;
  cvUploaded: boolean;
}

export interface JobApplicantResponse {
  applicationId: string;
  jobId: string;
  individualUserId: string;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  location?: string | null;
  profession?: string | null;
  skills?: string | null;
  status: string;
  appliedAt: string;
  cvUploaded: boolean;
  cvDocument?: string | null;
}

export interface AppliedJobResponse {
  applicationId: string;
  status: string;
  appliedAt: string;
  cvUploaded: boolean;
  job: JobPostResponse;
}

export async function fetchJobs(params: {
  q?: string;
  category?: string;
  sector?: string;
  location?: string;
  contractType?: string;
  contractDuration?: string;
  minRate?: number | string;
  maxRate?: number | string;
} = {}, page = 0): Promise<PageResponse<JobPostResponse>> {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.category) query.set('category', params.category);
  if (params.sector) query.set('sector', params.sector);
  if (params.location) query.set('location', params.location);
  if (params.contractType) query.set('contractType', params.contractType);
  if (params.contractDuration) query.set('contractDuration', params.contractDuration);
  if (params.minRate !== undefined) query.set('minRate', String(params.minRate));
  if (params.maxRate !== undefined) query.set('maxRate', String(params.maxRate));
  query.set('page', String(page));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiRequest(`/jobs${suffix}`);
}

export async function fetchJob(jobId: string): Promise<JobPostResponse> {
  return apiRequest(`/jobs/${encodeURIComponent(jobId)}`);
}

export async function createJob(payload: JobPostPayload): Promise<JobPostResponse> {
  return apiRequest('/jobs', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function applyForJob(jobId: string, payload: { cvDocument?: string } = {}): Promise<JobApplicationResponse> {
  return apiRequest(`/jobs/${jobId}/applications`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function fetchJobApplicants(jobId: string, page = 0): Promise<PageResponse<JobApplicantResponse>> {
  return apiRequest(`/jobs/${jobId}/applications?page=${page}`);
}

export async function fetchMyJobApplications(page = 0): Promise<PageResponse<AppliedJobResponse>> {
  return apiRequest(`/jobs/applications/me?page=${page}`);
}

// HIDDEN is set by an admin (moderation); owners see it but cannot change it.
export type JobStatus = 'OPEN' | 'CLOSED' | 'HIDDEN';
export type CompanyApplicationAction = 'SHORTLISTED' | 'REJECTED' | 'HIRED';

export async function updateJob(jobId: string, payload: JobPostPayload): Promise<JobPostResponse> {
  return apiRequest(`/jobs/${jobId}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function updateJobStatus(jobId: string, status: JobStatus): Promise<JobPostResponse> {
  return apiRequest(`/jobs/${jobId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

export async function deleteJob(jobId: string): Promise<void> {
  await apiRequest(`/jobs/${jobId}`, { method: 'DELETE' });
}

export async function updateApplicationStatus(
  jobId: string,
  applicationId: string,
  status: CompanyApplicationAction
): Promise<JobApplicantResponse> {
  return apiRequest(`/jobs/${jobId}/applications/${applicationId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

export async function withdrawApplication(applicationId: string): Promise<AppliedJobResponse> {
  return apiRequest(`/jobs/applications/${applicationId}/withdraw`, { method: 'POST' });
}
