import { FormEvent, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, Building2, Clock, FileText, Inbox, MapPin, Plus, Search, SearchX, SlidersHorizontal, Tag, Timer, UsersRound
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AppliedJobResponse,
  applyForJob,
  CompanyApplicationAction,
  createJob,
  CvRequirement,
  deleteJob,
  fetchJob,
  fetchJobApplicants,
  fetchJobs,
  fetchMyJobApplications,
  JobApplicantResponse,
  JobPostPayload,
  JobPostResponse,
  updateApplicationStatus,
  updateJob,
  updateJobStatus,
  withdrawApplication
} from '../api/jobs';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import ReportButton from '../components/ReportButton';
import { fetchActiveAds, type ActiveAdResponse } from '../api/ads';
import { fetchCompanySectors, fetchJobContractTypes } from '../api/metadata';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '../components/EmptyState';
import InitialAvatar from '../components/InitialAvatar';
import Notice from '../components/Notice';
import { GateCard, Meta, MetaGrid, PageContainer, PageHeader } from '../components/Page';
import StatusBadge from '../components/StatusBadge';
import LoadMore from '../components/LoadMore';
import type { PageResponse } from '../api/http';

interface JobFilters {
  q: string;
  category: string;
  sector: string;
  location: string;
  contractType: string;
  contractDuration: string;
  minRate: string;
  maxRate: string;
}

interface JobFormState {
  title: string;
  description: string;
  category: string;
  sector: string;
  location: string;
  hoursPerWeek: string;
  hourlyRate: string;
  contractType: string;
  contractDuration: string;
  cvRequirement: CvRequirement;
}

const initialFilters: JobFilters = {
  q: '',
  category: '',
  sector: '',
  location: '',
  contractType: '',
  contractDuration: '',
  minRate: '',
  maxRate: ''
};

const moreFilterKeys: (keyof JobFilters)[] = ['category', 'sector', 'contractType', 'contractDuration', 'minRate', 'maxRate'];

// Descriptions longer than this are clamped to 3 lines with a "Show more" toggle.
const LONG_DESCRIPTION = 220;

const enter = 'animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300 motion-reduce:animate-none';

const initialForm: JobFormState = {
  title: '',
  description: '',
  category: '',
  sector: '',
  location: '',
  hoursPerWeek: '',
  hourlyRate: '',
  contractType: '',
  contractDuration: '',
  cvRequirement: 'NOT_REQUIRED'
};

const cvRequirementLabels: Record<CvRequirement, string> = {
  REQUIRED: 'Required',
  OPTIONAL: 'Optional',
  NOT_REQUIRED: 'Not Required'
};

const applicationStatusLabels: Record<string, string> = {
  SUBMITTED: 'Submitted',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
  HIRED: 'Hired',
  WITHDRAWN: 'Withdrawn'
};

// Mirrors the backend's allowed company moves (JobPostController.canCompanyMove).
const companyActionsByStatus: Record<string, { status: CompanyApplicationAction; label: string }[]> = {
  SUBMITTED: [
    { status: 'SHORTLISTED', label: 'Shortlist' },
    { status: 'HIRED', label: 'Hire' },
    { status: 'REJECTED', label: 'Reject' }
  ],
  SHORTLISTED: [
    { status: 'HIRED', label: 'Hire' },
    { status: 'REJECTED', label: 'Reject' }
  ]
};

const canWithdraw = (status: string) => status === 'SUBMITTED' || status === 'SHORTLISTED';

const toFormState = (job: JobPostResponse): JobFormState => ({
  title: job.title ?? '',
  description: job.description ?? '',
  category: job.category ?? '',
  sector: job.sector ?? '',
  location: job.location ?? '',
  hoursPerWeek: job.hoursPerWeek != null ? String(job.hoursPerWeek) : '',
  hourlyRate: job.hourlyRate != null ? String(job.hourlyRate) : '',
  contractType: job.contractType ?? '',
  contractDuration: job.contractDuration ?? '',
  cvRequirement: job.cvRequirement ?? 'NOT_REQUIRED'
});

const readFileAsDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
  reader.readAsDataURL(file);
});

const formatMoney = (value?: number | null) => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Not set';
  }
  return `LKR ${Number(value).toLocaleString('en-LK')}`;
};

const normalizeOptional = (value: string) => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const parsePositiveNumber = (value: string): number | null => {
  if (!value.trim()) {
    return null;
  }
  const numeric = Number(value);
  if (Number.isNaN(numeric) || numeric <= 0) {
    return null;
  }
  return numeric;
};

const parseOptionalNumber = (value: string): number | undefined => {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? numeric : undefined;
};

const normalizeMediaUrl = (value?: string | null) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  if (/^(data:|blob:|https?:\/\/|\/)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return `https://${trimmed}`;
};

const getAdMediaSource = (ad: ActiveAdResponse) => {
  const uploadedMedia = ad.mediaContent?.trim();
  if (uploadedMedia) {
    return uploadedMedia;
  }
  return normalizeMediaUrl(ad.mediaUrl) || '';
};

const isVideoAd = (ad: ActiveAdResponse) => {
  const source = getAdMediaSource(ad).toLowerCase();
  if (source.startsWith('data:image/')) {
    return false;
  }
  if (source.startsWith('data:video/')) {
    return true;
  }
  if (/\.(jpg|jpeg|png|gif|webp|avif|svg)(\?|#|$)/i.test(source)) {
    return false;
  }
  if (/\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(source)) {
    return true;
  }
  return ad.adType.toLowerCase().includes('video');
};

const normalizeExternalUrl = (value?: string | null) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export default function Jobs() {
  const { user } = useAuth();
  const { t, formatDate } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState<JobPostResponse[]>([]);
  const [jobsMeta, setJobsMeta] = useState<PageResponse<unknown> | null>(null);
  const [searchedFilters, setSearchedFilters] = useState<JobFilters>(initialFilters);
  const [appliedMeta, setAppliedMeta] = useState<PageResponse<unknown> | null>(null);
  const [applicantsMeta, setApplicantsMeta] = useState<Record<string, PageResponse<unknown>>>({});
  // Home's sector shortcuts link here as /jobs?sector=…
  const [filters, setFilters] = useState<JobFilters>(() => ({
    ...initialFilters,
    q: searchParams.get('q') ?? '',
    sector: searchParams.get('sector') ?? ''
  }));
  const [showMoreFilters, setShowMoreFilters] = useState(() => Boolean(searchParams.get('sector')));
  const { jobId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  // A job opened by link that isn't in the current list (filtered out, or from My applications).
  const [fetchedJob, setFetchedJob] = useState<JobPostResponse | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  // Where the list was scrolled to when a job was opened, so "Back to Jobs" returns there.
  const listScrollRef = useRef(0);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState<JobFormState>(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [applicationNotice, setApplicationNotice] = useState<string | null>(null);
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [applicationCvFiles, setApplicationCvFiles] = useState<Record<string, File | null>>({});
  const [appliedJobs, setAppliedJobs] = useState<AppliedJobResponse[]>([]);
  const [appliedJobsLoading, setAppliedJobsLoading] = useState(false);
  const [appliedJobsError, setAppliedJobsError] = useState<string | null>(null);
  const [applicantsByJobId, setApplicantsByJobId] = useState<Record<string, JobApplicantResponse[]>>({});
  const [applicantsLoadingJobId, setApplicantsLoadingJobId] = useState<string | null>(null);
  const [applicantsError, setApplicantsError] = useState<string | null>(null);
  const [ads, setAds] = useState<ActiveAdResponse[]>([]);
  const [adsError, setAdsError] = useState<string | null>(null);
  const [adsLoading, setAdsLoading] = useState(false);
  const [contractTypes, setContractTypes] = useState<string[]>([]);
  const [companySectors, setCompanySectors] = useState<string[]>([]);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const activeMoreFilters = moreFilterKeys.filter((key) => filters[key].trim()).length;
  const canCreate = user?.role === 'COMPANY' || user?.role === 'ADMIN';
  const canViewApplicants = user?.role === 'COMPANY';
  const canApply = user?.role === 'INDIVIDUAL';
  const showAds = user?.role === 'INDIVIDUAL';
  const showAside = canCreate || (showAds && !adsError);

  // page > 0 appends ("Load more") using the filters of the last search, not half-typed ones.
  const loadJobs = async (nextFilters: JobFilters, page = 0) => {
    setLoading(true);
    setError(null);
    if (page === 0) {
      setSearchedFilters(nextFilters);
    }
    try {
      const minRate = parseOptionalNumber(nextFilters.minRate);
      const maxRate = parseOptionalNumber(nextFilters.maxRate);
      const data = await fetchJobs({
        q: nextFilters.q.trim() || undefined,
        category: nextFilters.category.trim() || undefined,
        sector: nextFilters.sector.trim() || undefined,
        location: nextFilters.location.trim() || undefined,
        contractType: nextFilters.contractType.trim() || undefined,
        contractDuration: nextFilters.contractDuration.trim() || undefined,
        minRate,
        maxRate
      }, page);
      setJobs((prev) => (page === 0 ? data.content : [...prev, ...data.content]));
      setJobsMeta(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to load jobs.');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const loadMyApplications = async (page = 0) => {
    if (!canApply) {
      setAppliedJobs([]);
      return;
    }

    setAppliedJobsLoading(true);
    setAppliedJobsError(null);
    try {
      const data = await fetchMyJobApplications(page);
      setAppliedJobs((prev) => (page === 0 ? data.content : [...prev, ...data.content]));
      setAppliedMeta(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to load applied jobs.');
      setAppliedJobsError(message);
    } finally {
      setAppliedJobsLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setJobs([]);
      return;
    }
    loadJobs(filters).catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!user || !canApply) {
      setAppliedJobs([]);
      return;
    }
    loadMyApplications().catch(() => undefined);
  }, [user, canApply]);

  useEffect(() => {
    Promise.all([fetchJobContractTypes(), fetchCompanySectors()])
      .then(([contractTypeData, sectorData]) => {
        setContractTypes(contractTypeData);
        setCompanySectors(sectorData);
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('Failed to load job metadata.')));
  }, []);

  useEffect(() => {
    if (!user || !showAds) {
      setAds([]);
      return;
    }
    setAdsLoading(true);
    setAdsError(null);
    fetchActiveAds()
      .then((data) => setAds(data))
      .catch((err) => {
        setAdsError(err instanceof Error ? err.message : t('Failed to load ads.'));
      })
      .finally(() => setAdsLoading(false));
  }, [user, showAds]);

  const listedJob = jobId ? jobs.find((job) => job.id === jobId) : undefined;
  const selectedJob = jobId ? listedJob ?? (fetchedJob?.id === jobId ? fetchedJob : null) : null;
  const jobLink = (id: string) => ({ pathname: `/jobs/${id}`, search: location.search });

  useEffect(() => {
    if (!user || !jobId || listedJob || loading) {
      return;
    }
    setDetailError(null);
    fetchJob(jobId)
      .then(setFetchedJob)
      .catch((err) => setDetailError(err instanceof Error ? err.message : t('Failed to load jobs.')));
  }, [user, jobId, Boolean(listedJob), loading]);

  useEffect(() => {
    // The job page replaces the list: start at the top with focus on the job title.
    // Back on the list, return to where the user was.
    if (jobId) {
      window.scrollTo(0, 0);
      detailHeadingRef.current?.focus();
    } else {
      window.scrollTo(0, listScrollRef.current);
    }
  }, [jobId, Boolean(selectedJob)]);

  useEffect(() => {
    if (canViewApplicants && selectedJob) {
      loadApplicants(selectedJob.id).catch(() => undefined);
    }
  }, [canViewApplicants, selectedJob?.id]);

  const replaceJob = (updated: JobPostResponse) => {
    setJobs((prev) => prev.map((existing) => (existing.id === updated.id ? updated : existing)));
    setFetchedJob((prev) => (prev?.id === updated.id ? updated : prev));
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      return;
    }
    loadJobs(filters).catch(() => undefined);
  };

  const handleClear = () => {
    setFilters(initialFilters);
    // Drop ?sector=/?q= from Home's shortcuts so a reload doesn't re-apply them.
    setSearchParams({}, { replace: true });
    if (!user) {
      return;
    }
    loadJobs(initialFilters).catch(() => undefined);
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!user) {
      setFormError(t('Login required to create a job.'));
      return;
    }

    if (!canCreate) {
      setFormError(t('Only job provider accounts can post jobs.'));
      return;
    }

    const hours = parsePositiveNumber(form.hoursPerWeek);
    const rate = parsePositiveNumber(form.hourlyRate);

    if (!form.title.trim() || !form.description.trim() || !form.contractDuration.trim()) {
      setFormError(t('Title, description, and contract duration are required.'));
      return;
    }
    if (hours === null || rate === null) {
      setFormError(t('Hours per week and hourly rate must be positive numbers.'));
      return;
    }
    if (hours > 168) {
      setFormError(t('Hours per week must be between 1 and 168.'));
      return;
    }

    const payload: JobPostPayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      contractDuration: form.contractDuration.trim(),
      hoursPerWeek: hours,
      hourlyRate: rate,
      category: normalizeOptional(form.category),
      sector: normalizeOptional(form.sector),
      location: normalizeOptional(form.location),
      contractType: normalizeOptional(form.contractType),
      cvRequirement: form.cvRequirement
    };

    try {
      if (editingJobId) {
        await updateJob(editingJobId, payload);
        setEditingJobId(null);
        setFormSuccess(t('Job updated.'));
      } else {
        await createJob(payload);
        setFormSuccess(t('Job posted successfully.'));
      }
      setForm(initialForm);
      await loadJobs(filters);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to save job post.');
      setFormError(message);
    }
  };

  const handleApply = async (job: JobPostResponse) => {
    if (!user) {
      setError(t('Login required to apply for jobs.'));
      return;
    }
    if (!canApply) {
      setError(t('Only individual accounts can apply for jobs.'));
      return;
    }

    setError(null);
    setApplicationNotice(null);
    setApplyingJobId(job.id);
    try {
      const cvRequirement = job.cvRequirement ?? 'NOT_REQUIRED';
      const cvFile = applicationCvFiles[job.id] ?? null;
      if (cvRequirement === 'REQUIRED' && !cvFile) {
        setError(t('Upload your CV before applying for this job.'));
        return;
      }

      const cvDocument = cvFile ? await readFileAsDataUrl(cvFile) : undefined;
      await applyForJob(job.id, { cvDocument });
      replaceJob({ ...job, applied: true });
      setApplicationCvFiles((prev) => ({ ...prev, [job.id]: null }));
      setApplicationNotice(t('Application submitted.'));
      await loadMyApplications();
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to apply for job.');
      setError(message);
    } finally {
      setApplyingJobId(null);
    }
  };

  const loadApplicants = async (id: string, page = 0) => {
    if (page === 0 && applicantsByJobId[id]) {
      return;
    }
    setApplicantsError(null);
    setApplicantsLoadingJobId(id);
    try {
      const data = await fetchJobApplicants(id, page);
      setApplicantsByJobId((prev) => ({ ...prev, [id]: page === 0 ? data.content : [...(prev[id] ?? []), ...data.content] }));
      setApplicantsMeta((prev) => ({ ...prev, [id]: data }));
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to load applicants.');
      setApplicantsError(message);
    } finally {
      setApplicantsLoadingJobId(null);
    }
  };

  const openForm = (job: JobPostResponse | null) => {
    setEditingJobId(job?.id ?? null);
    setForm(job ? toFormState(job) : initialForm);
    setFormError(null);
    setFormSuccess(null);
    // Focusing the title also scrolls the form into view on phones.
    requestAnimationFrame(() => document.getElementById('jobTitle')?.focus());
  };

  const handleCancelEdit = () => {
    setEditingJobId(null);
    setForm(initialForm);
    setFormError(null);
  };

  const runAction = async (actionId: string, action: () => Promise<void>, fallbackError: string) => {
    setError(null);
    setApplicationNotice(null);
    setBusyActionId(actionId);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackError);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleJobStatus = (job: JobPostResponse) => runAction(job.id, async () => {
    replaceJob(await updateJobStatus(job.id, job.status === 'OPEN' ? 'CLOSED' : 'OPEN'));
  }, t('Failed to update job status.'));

  const handleDeleteJob = (job: JobPostResponse) => {
    if (!window.confirm(t('Delete "{title}"? This cannot be undone.', { title: job.title }))) {
      return;
    }
    return runAction(job.id, async () => {
      await deleteJob(job.id);
      setJobs((prev) => prev.filter((existing) => existing.id !== job.id));
      setJobsMeta((prev) => (prev ? { ...prev, totalElements: prev.totalElements - 1 } : prev));
      if (editingJobId === job.id) {
        handleCancelEdit();
      }
      if (jobId === job.id) {
        navigate({ pathname: '/jobs', search: location.search }, { replace: true });
      }
    }, t('Failed to delete job.'));
  };

  const handleApplicantAction = (applicant: JobApplicantResponse, status: CompanyApplicationAction) =>
    runAction(applicant.applicationId, async () => {
      const updated = await updateApplicationStatus(applicant.jobId, applicant.applicationId, status);
      setApplicantsByJobId((prev) => ({
        ...prev,
        [applicant.jobId]: (prev[applicant.jobId] ?? []).map((existing) => (
          existing.applicationId === applicant.applicationId ? updated : existing
        ))
      }));
    }, t('Failed to update application.'));

  const handleWithdraw = (application: AppliedJobResponse) => {
    if (!window.confirm(t('Withdraw your application for "{title}"? You cannot apply to this job again.', { title: application.job.title }))) {
      return;
    }
    return runAction(application.applicationId, async () => {
      const updated = await withdrawApplication(application.applicationId);
      setAppliedJobs((prev) => prev.map((existing) => (
        existing.applicationId === application.applicationId ? updated : existing
      )));
      setApplicationNotice(t('Application withdrawn.'));
    }, t('Failed to withdraw application.'));
  };

  if (!user) {
    return (
      <GateCard title={t('Job Feed')} message={t('Login is required to browse job posts.')}>
        <Link className={buttonVariants()} to="/login" state={{ from: location.pathname + location.search }}>{t('Login')}</Link>
        <Link className={buttonVariants({ variant: 'outline' })} to="/">{t('Back to Home')}</Link>
      </GateCard>
    );
  }

  const renderDetail = (job: JobPostResponse) => {
    const tags = [job.category, job.sector, job.location].filter(Boolean) as string[];
    const isApplied = Boolean(job.applied);
    const isApplying = applyingJobId === job.id;
    const cvRequirement = job.cvRequirement ?? 'NOT_REQUIRED';
    const showCvUpload = canApply && cvRequirement !== 'NOT_REQUIRED' && !isApplied;
    const applicants = applicantsByJobId[job.id];
    return (
      <article key={job.id} aria-labelledby="job-detail-title" className="flex flex-col gap-5 rounded-xl border bg-white p-5 shadow-sm animate-in fade-in duration-200 motion-reduce:animate-none">
        <div className="flex items-start gap-3">
          <InitialAvatar name={job.companyName} className="size-14 text-2xl" />
          <div className="min-w-0 flex-1">
            <h2 id="job-detail-title" ref={detailHeadingRef} tabIndex={-1} className="mb-1 text-xl outline-none md:text-2xl">
              {job.title}
            </h2>
            <p className="text-sm text-muted-foreground">
              {job.companyName}
              <span aria-hidden="true"> · </span>
              {formatDate(job.createdAt)}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.status === 'CLOSED' && <Badge variant="secondary">{t('Closed')}</Badge>}
              {job.status === 'HIDDEN' && <Badge variant="destructive">{t('Hidden by admin')}</Badge>}
              {isApplied && <StatusBadge status="APPLIED" label={t('Applied')} />}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <span className="block text-2xl leading-tight font-bold">{t(formatMoney(job.hourlyRate))}</span>
            <span className="text-xs text-muted-foreground">{t('per hour')}</span>
          </div>
        </div>

        {canApply && (
          <div className="flex flex-wrap items-end gap-2">
            {showCvUpload && (
              <Field className="min-w-[min(100%,280px)] flex-1 w-auto">
                <FieldLabel htmlFor={`job-cv-${job.id}`}>
                  {cvRequirement === 'REQUIRED' ? t('CV (required)') : t('CV (optional)')}
                </FieldLabel>
                <Input
                  id={`job-cv-${job.id}`}
                  type="file"
                  accept=".pdf,.doc,.docx,image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setApplicationCvFiles((prev) => ({ ...prev, [job.id]: file }));
                  }}
                />
              </Field>
            )}
            <ReportButton targetType="JOB" targetId={job.id} targetName={job.title} />
            <Button
              type="button"
              disabled={isApplied || isApplying}
              onClick={() => handleApply(job)}
            >
              {isApplied ? t('Applied') : isApplying ? t('Applying...') : t('Apply')}
            </Button>
          </div>
        )}
        {canViewApplicants && (
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="outline" type="button" onClick={() => openForm(job)}>
              {t('Edit')}
            </Button>
            {job.status !== 'HIDDEN' && (
              <Button variant="outline"
                type="button"
                disabled={busyActionId === job.id}
                onClick={() => handleToggleJobStatus(job)}
              >
                {job.status === 'OPEN' ? t('Close job') : t('Reopen job')}
              </Button>
            )}
            <Button variant="outline"
              type="button"
              disabled={busyActionId === job.id}
              onClick={() => handleDeleteJob(job)}
            >
              {t('Delete')}
            </Button>
          </div>
        )}

        <MetaGrid>
          <Meta icon={Clock} label={t('Hours per week')}>{job.hoursPerWeek ?? t('Not set')}</Meta>
          <Meta icon={Timer} label={t('Contract')}>
            {job.contractType ? `${job.contractType} • ` : ''}
            {job.contractDuration}
          </Meta>
          <Meta icon={FileText} label={t('CV')}>{t(cvRequirementLabels[cvRequirement])}</Meta>
          {job.location && <Meta icon={MapPin} label={t('Location')}>{job.location}</Meta>}
          {job.sector && <Meta icon={Building2} label={t('Sector')}>{job.sector}</Meta>}
          {job.category && <Meta icon={Tag} label={t('Category')}>{job.category}</Meta>}
        </MetaGrid>

        <section className="flex flex-col gap-2 border-t pt-4">
          <h3 className="mb-0 text-base">{t('About the job')}</h3>
          <p className="text-sm leading-relaxed whitespace-pre-line">{job.description}</p>
        </section>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge key={`${job.id}-${tag}`} variant="secondary">{tag}</Badge>
            ))}
          </div>
        )}

        {canViewApplicants && (
          <section className="flex flex-col gap-3 border-t pt-4" aria-labelledby="job-applicants-title">
            <h3 id="job-applicants-title" className="mb-0 text-base">
              {t('Applicants')}{applicantsMeta[job.id] ? ` (${applicantsMeta[job.id].totalElements})` : ''}
            </h3>
            {applicantsError && <Notice error>{t(applicantsError)}</Notice>}
            {applicantsLoadingJobId === job.id && <Notice>{t('Loading applicants...')}</Notice>}
            {applicantsByJobId[job.id]?.length === 0 && applicantsLoadingJobId !== job.id && (
              <EmptyState icon={UsersRound} title={t('No applicants yet.')} />
            )}
            {applicantsByJobId[job.id]?.map((applicant) => (
              <article key={applicant.applicationId} className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <InitialAvatar name={applicant.fullName} className="size-9 text-base" />
                  <div className="min-w-0 flex-1">
                    <h4>{applicant.fullName || t('Unnamed applicant')}</h4>
                    <p className="text-sm text-muted-foreground">{applicant.profession || t('Profession not specified')}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={applicant.status} label={t(applicationStatusLabels[applicant.status] ?? applicant.status)} />
                    <span className="text-xs text-muted-foreground">{formatDate(applicant.appliedAt)}</span>
                  </div>
                </div>
                {applicant.status === 'WITHDRAWN' ? (
                  <p className="text-sm text-muted-foreground">{t('Contact details hidden — this applicant withdrew.')}</p>
                ) : (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 text-sm [&>div]:flex [&>div]:min-w-0 [&>div]:flex-col [&>div]:gap-0.5">
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('Phone')}</span>
                    <span>{applicant.phone || t('Not provided')}</span>
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('Email')}</span>
                    <span>{applicant.email || t('Not provided')}</span>
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('Location')}</span>
                    <span>{applicant.location || t('Not provided')}</span>
                  </div>
                </div>
                )}
                {applicant.skills && (
                  <div className="flex flex-wrap gap-1.5">
                    {applicant.skills.split(',').map((skill) => skill.trim()).filter(Boolean).map((skill) => (
                      <Badge key={`${applicant.applicationId}-${skill}`} variant="secondary">{skill}</Badge>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-end gap-2">
                  {applicant.cvUploaded && applicant.cvDocument ? (
                    <a
                      className={buttonVariants({ variant: 'outline' })}
                      href={applicant.cvDocument}
                      target="_blank"
                      rel="noreferrer"
                      download
                    >
                      {t('View CV')}
                    </a>
                  ) : applicant.status !== 'WITHDRAWN' && (
                    <span className="text-sm text-muted-foreground">{t('No CV uploaded')}</span>
                  )}
                  <ReportButton
                    targetType="APPLICATION"
                    targetId={applicant.applicationId}
                    targetName={applicant.fullName}
                  />
                  {(companyActionsByStatus[applicant.status] ?? []).map((action) => (
                    <Button
                      key={action.status}
                      variant={action.status === 'REJECTED' ? 'outline' : 'default'}
                      type="button"
                      disabled={busyActionId === applicant.applicationId}
                      onClick={() => handleApplicantAction(applicant, action.status)}
                    >
                      {t(action.label)}
                    </Button>
                  ))}
                </div>
              </article>
            ))}
            <LoadMore
              meta={applicantsMeta[job.id] ?? null}
              shown={applicants?.length ?? 0}
              loading={applicantsLoadingJobId === job.id}
              onMore={() => loadApplicants(job.id, (applicantsMeta[job.id]?.page ?? 0) + 1)}
            />
          </section>
        )}
      </article>
    );
  };

  const jobForm = (
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
              <h3>{editingJobId ? t('Edit job') : t('Post a job')}</h3>
              <p className="text-sm text-muted-foreground">
                {editingJobId
                  ? t('Update the details of your job post.')
                  : t('Job provider accounts can list open roles for job seekers.')}
              </p>
              {formError && <Notice error>{t(formError)}</Notice>}
              {formSuccess && <Notice>{formSuccess}</Notice>}
              <form className="flex flex-col gap-4" onSubmit={handleCreate}>
                <Field>
                  <FieldLabel htmlFor="jobTitle">{t('Job title')}</FieldLabel>
                  <Input
                    id="jobTitle"
                    value={form.title}
                    onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                    placeholder={t('Part-time barista')}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobDescription">{t('Description')}</FieldLabel>
                  <Textarea
                    id="jobDescription"
                    rows={4}
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder={t('Describe responsibilities, shift times, and requirements')}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobCategoryInput">{t('Category')}</FieldLabel>
                  <Input
                    id="jobCategoryInput"
                    value={form.category}
                    onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobSectorInput">{t('Sector')}</FieldLabel>
                  <NativeSelect className="w-full"
                    id="jobSectorInput"
                    value={form.sector}
                    onChange={(event) => setForm((prev) => ({ ...prev, sector: event.target.value }))}
                  >
                    <NativeSelectOption value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</NativeSelectOption>
                    {form.sector && !companySectors.includes(form.sector) && (
                      <NativeSelectOption value={form.sector}>{form.sector}</NativeSelectOption>
                    )}
                    {companySectors.map((sector) => (
                      <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobLocationInput">{t('Location')}</FieldLabel>
                  <Input
                    id="jobLocationInput"
                    value={form.location}
                    onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobHours">{t('Hours per week')}</FieldLabel>
                  <Input
                    id="jobHours"
                    type="number"
                    min="1"
                    max="168"
                    step="1"
                    value={form.hoursPerWeek}
                    onChange={(event) => setForm((prev) => ({ ...prev, hoursPerWeek: event.target.value }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobRate">{t('Hourly rate (LKR)')}</FieldLabel>
                  <Input
                    id="jobRate"
                    type="number"
                    min="1"
                    step="1"
                    value={form.hourlyRate}
                    onChange={(event) => setForm((prev) => ({ ...prev, hourlyRate: event.target.value }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobContractTypeInput">{t('Contract type')}</FieldLabel>
                  <NativeSelect className="w-full"
                    id="jobContractTypeInput"
                    value={form.contractType}
                    onChange={(event) => setForm((prev) => ({ ...prev, contractType: event.target.value }))}
                  >
                    <NativeSelectOption value="">{contractTypes.length > 0 ? t('Select contract type') : t('Loading contract types...')}</NativeSelectOption>
                    {form.contractType && !contractTypes.includes(form.contractType) && (
                      <NativeSelectOption value={form.contractType}>{form.contractType}</NativeSelectOption>
                    )}
                    {contractTypes.map((contractType) => (
                      <NativeSelectOption key={contractType} value={contractType}>{contractType}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobContractDurationInput">{t('Contract duration')}</FieldLabel>
                  <Input
                    id="jobContractDurationInput"
                    value={form.contractDuration}
                    onChange={(event) => setForm((prev) => ({ ...prev, contractDuration: event.target.value }))}
                    placeholder={t('3 months')}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="jobCvRequirement">{t('CV requirement')}</FieldLabel>
                  <NativeSelect className="w-full"
                    id="jobCvRequirement"
                    value={form.cvRequirement}
                    onChange={(event) => setForm((prev) => ({
                      ...prev,
                      cvRequirement: event.target.value as CvRequirement
                    }))}
                  >
                    <NativeSelectOption value="REQUIRED">{t('Required')}</NativeSelectOption>
                    <NativeSelectOption value="OPTIONAL">{t('Optional')}</NativeSelectOption>
                    <NativeSelectOption value="NOT_REQUIRED">{t('Not Required')}</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <Button type="submit">{editingJobId ? t('Save changes') : t('Publish Job')}</Button>
                {editingJobId && (
                  <Button variant="outline" type="button" onClick={handleCancelEdit}>
                    {t('Cancel')}
                  </Button>
                )}
              </form>
            </div>
  );

  let detail: ReactNode = null;
  if (selectedJob) {
    detail = renderDetail(selectedJob);
  } else if (jobId && detailError) {
    detail = (
      <EmptyState icon={SearchX} title={t('This job is not available')}>
        {t('It may have been closed or removed.')}
      </EmptyState>
    );
  } else if (jobId) {
    detail = (
      <div className="flex flex-col gap-4 rounded-xl border bg-white p-5" aria-hidden="true">
        <div className="flex gap-3">
          <Skeleton className="size-14 rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    );
  }

  return (
    <PageContainer>
      {!jobId && (
        <>
        <PageHeader
          title={t('Job Feed')}
          description={t('Discover part-time opportunities and job provider postings.')}
          aside={(
            <div className="flex items-center gap-3">
              <span>{loading ? t('Loading jobs...') : t(canViewApplicants ? '{count} jobs' : '{count} open roles', { count: jobsMeta?.totalElements ?? jobs.length })}</span>
              {canCreate && (
                <Button type="button" onClick={() => openForm(null)}>
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  {t('Post a job')}
                </Button>
              )}
            </div>
          )}
        />

      <form className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs" onSubmit={handleSearch} role="search">
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <Field className="md:flex-[2]">
            <FieldLabel htmlFor="jobQuery" className="sr-only">{t('Search')}</FieldLabel>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="jobQuery"
                className="h-9 pl-8"
                placeholder={t('Search by title, job provider, or description')}
                value={filters.q}
                onChange={(event) => setFilters((prev) => ({ ...prev, q: event.target.value }))}
              />
            </div>
          </Field>
          <Field className="md:flex-1">
            <FieldLabel htmlFor="jobLocation" className="sr-only">{t('Location')}</FieldLabel>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="jobLocation"
                className="h-9 pl-8"
                placeholder={t('Colombo, Kandy, Galle')}
                value={filters.location}
                onChange={(event) => setFilters((prev) => ({ ...prev, location: event.target.value }))}
              />
            </div>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">{t('Search')}</Button>
            <Button
              variant="outline"
              size="lg"
              type="button"
              aria-expanded={showMoreFilters}
              aria-controls="moreJobFilters"
              onClick={() => setShowMoreFilters((open) => !open)}
            >
              <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
              {t('More filters')}
              {activeMoreFilters > 0 && <Badge className="ml-0.5 bg-amber-400 text-slate-900">{activeMoreFilters}</Badge>}
            </Button>
            <Button variant="ghost" size="lg" type="button" onClick={handleClear}>{t('Clear')}</Button>
          </div>
        </div>
        {showMoreFilters && (
          <div id="moreJobFilters" className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
          <Field>
            <FieldLabel htmlFor="jobCategory">{t('Category')}</FieldLabel>
            <Input
              id="jobCategory"
              placeholder={t('Education, Food, Transport...')}
              value={filters.category}
              onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="jobSector">{t('Sector')}</FieldLabel>
            <NativeSelect className="w-full"
              id="jobSector"
              value={filters.sector}
              onChange={(event) => setFilters((prev) => ({ ...prev, sector: event.target.value }))}
            >
              <NativeSelectOption value="">{t('All sectors')}</NativeSelectOption>
              {companySectors.map((sector) => (
                <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="jobContractType">{t('Contract type')}</FieldLabel>
            <NativeSelect className="w-full"
              id="jobContractType"
              value={filters.contractType}
              onChange={(event) => setFilters((prev) => ({ ...prev, contractType: event.target.value }))}
            >
              <NativeSelectOption value="">{t('All contract types')}</NativeSelectOption>
              {contractTypes.map((contractType) => (
                <NativeSelectOption key={contractType} value={contractType}>{contractType}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="jobContractDuration">{t('Contract duration')}</FieldLabel>
            <Input
              id="jobContractDuration"
              placeholder={t('3 months')}
              value={filters.contractDuration}
              onChange={(event) => setFilters((prev) => ({ ...prev, contractDuration: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="jobMinRate">{t('Hourly rate min (LKR)')}</FieldLabel>
            <Input
              id="jobMinRate"
              type="number"
              min="0"
              step="1"
              value={filters.minRate}
              onChange={(event) => setFilters((prev) => ({ ...prev, minRate: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="jobMaxRate">{t('Hourly rate max (LKR)')}</FieldLabel>
            <Input
              id="jobMaxRate"
              type="number"
              min="0"
              step="1"
              value={filters.maxRate}
              onChange={(event) => setFilters((prev) => ({ ...prev, maxRate: event.target.value }))}
            />
          </Field>
          </div>
        )}
      </form>

      {canApply && (
        <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3>{t('My applications')}</h3>
              <p>{t('Jobs you have already applied for.')}</p>
            </div>
            <span className="text-sm font-medium text-muted-foreground">
              {appliedJobsLoading ? t('Loading...') : t('{count} applications', { count: appliedMeta?.totalElements ?? appliedJobs.length })}
            </span>
          </div>
          {appliedJobsError && <Notice error>{t(appliedJobsError)}</Notice>}
          {!appliedJobsLoading && appliedJobs.length === 0 && !appliedJobsError && (
            <EmptyState icon={Inbox} title={t('You have not applied for any jobs yet.')}>
              {t('Jobs you apply for will show up here with their status.')}
            </EmptyState>
          )}
          {appliedJobs.length > 0 && (
            <div className="flex flex-col gap-3">
              {appliedJobs.map((application) => (
                <article key={application.applicationId} className="grid gap-3 rounded-lg border border-l-4 border-l-amber-300 bg-white p-4 text-sm sm:grid-cols-[2fr_repeat(3,minmax(0,1fr))] sm:items-center [&>div]:flex [&>div]:min-w-0 [&>div]:flex-col [&>div]:gap-0.5">
                  <div>
                    <h4><Link className="hover:underline" to={jobLink(application.job.id)}>{application.job.title}</Link></h4>
                    <p>{application.job.companyName}</p>
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('Applied')}</span>
                    <span>{formatDate(application.appliedAt)}</span>
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('Status')}</span>
                    <StatusBadge status={application.status} label={t(applicationStatusLabels[application.status] ?? application.status)} />
                  </div>
                  <div>
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t('CV')}</span>
                    <span>{application.cvUploaded ? t('Uploaded') : t('Not uploaded')}</span>
                  </div>
                  {canWithdraw(application.status) && (
                    <div>
                      <Button variant="outline"
                        type="button"
                        disabled={busyActionId === application.applicationId}
                        onClick={() => handleWithdraw(application)}
                      >
                        {busyActionId === application.applicationId ? t('Withdrawing...') : t('Withdraw')}
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          <LoadMore
            meta={appliedMeta}
            shown={appliedJobs.length}
            loading={appliedJobsLoading}
            onMore={() => loadMyApplications((appliedMeta?.page ?? 0) + 1)}
          />
        </section>
      )}
        </>
      )}

      {error && <Notice error>{t(error)}</Notice>}
      {applicationNotice && <Notice>{applicationNotice}</Notice>}

      <div className={`grid items-start gap-6 ${showAside ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
        {jobId ? (
          <div className="flex min-w-0 flex-col gap-4">
            <Link
              to={{ pathname: '/jobs', search: location.search }}
              className={`${buttonVariants({ variant: 'outline', size: 'sm' })} w-fit`}
            >
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              {t('Back to Jobs')}
            </Link>
            {detail}
          </div>
        ) : (
        <section aria-label={t('Job Feed')} className="flex min-w-0 flex-col gap-4">
          {loading && jobs.length === 0 && [0, 1, 2].map((index) => (
            <div key={index} className="flex flex-col gap-4 rounded-xl border bg-white p-5" aria-hidden="true">
              <div className="flex gap-3">
                <Skeleton className="size-11 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
                <Skeleton className="h-6 w-20" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ))}
          {!loading && jobs.length === 0 && (
            <EmptyState icon={SearchX} title={t('No matching jobs')}>
              {t('Try adjusting your search filters.')}
            </EmptyState>
          )}
          {jobs.map((job, index) => {
            const tags = [job.category, job.sector, job.location].filter(Boolean) as string[];
            const isApplied = Boolean(job.applied);
            const isApplying = applyingJobId === job.id;
            const cvRequirement = job.cvRequirement ?? 'NOT_REQUIRED';
            const showCvUpload = canApply && cvRequirement !== 'NOT_REQUIRED' && !isApplied;
            const description = job.description ?? '';
            const isLong = description.length > LONG_DESCRIPTION || description.split('\n').length > 4;
            const descriptionOpen = Boolean(expandedDescriptions[job.id]);
            const viewJob = (
              <Link
                className={buttonVariants({ variant: 'outline' })}
                to={jobLink(job.id)}
                onClick={() => { listScrollRef.current = window.scrollY; }}
              >
                {t('View job')}
              </Link>
            );
            return (
              <article
                key={job.id}
                className={`flex flex-col gap-4 rounded-xl border bg-white p-5 shadow-xs transition-[box-shadow,border-color] hover:border-amber-200 hover:shadow-md ${enter}`}
                style={{ animationDelay: `${Math.min(index, 5) * 60}ms` }}
              >
                <div className="flex items-start gap-3">
                  <InitialAvatar name={job.companyName} />
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-0.5">
                      <Link
                        className="hover:underline"
                        to={jobLink(job.id)}
                        onClick={() => { listScrollRef.current = window.scrollY; }}
                      >
                        {job.title}
                      </Link>
                      {job.status === 'CLOSED' && <Badge variant="secondary" className="ml-2 align-middle">{t('Closed')}</Badge>}
                      {job.status === 'HIDDEN' && <Badge variant="destructive" className="ml-2 align-middle">{t('Hidden by admin')}</Badge>}
                      {isApplied && <StatusBadge status="APPLIED" label={t('Applied')} className="ml-2 align-middle" />}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {job.companyName}
                      <span aria-hidden="true"> · </span>
                      {formatDate(job.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="block text-lg leading-tight font-bold">{t(formatMoney(job.hourlyRate))}</span>
                    <span className="text-xs text-muted-foreground">{t('per hour')}</span>
                  </div>
                </div>
                <div>
                  <p id={`job-desc-${job.id}`} className={`text-sm whitespace-pre-line ${isLong && !descriptionOpen ? 'line-clamp-3' : ''}`}>
                    {description}
                  </p>
                  {isLong && (
                    <Button
                      variant="link"
                      size="sm"
                      type="button"
                      className="h-auto px-0"
                      aria-expanded={descriptionOpen}
                      aria-controls={`job-desc-${job.id}`}
                      onClick={() => setExpandedDescriptions((prev) => ({ ...prev, [job.id]: !descriptionOpen }))}
                    >
                      {descriptionOpen ? t('Show less') : t('Show more')}
                    </Button>
                  )}
                </div>
                <MetaGrid>
                  <Meta icon={Clock} label={t('Hours per week')}>{job.hoursPerWeek ?? t('Not set')}</Meta>
                  <Meta icon={Timer} label={t('Contract')}>
                    {job.contractType ? `${job.contractType} • ` : ''}
                    {job.contractDuration}
                  </Meta>
                  <Meta icon={FileText} label={t('CV')}>{t(cvRequirementLabels[cvRequirement])}</Meta>
                </MetaGrid>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <Badge key={`${job.id}-${tag}`} variant="secondary">{tag}</Badge>
                    ))}
                  </div>
                )}
                {canApply && (
                  <div className="flex flex-wrap items-end gap-2">
                    {showCvUpload && (
                      <Field className="min-w-[min(100%,280px)] flex-1 w-auto">
                        <FieldLabel htmlFor={`job-cv-${job.id}`}>
                          {cvRequirement === 'REQUIRED' ? t('CV (required)') : t('CV (optional)')}
                        </FieldLabel>
                        <Input
                          id={`job-cv-${job.id}`}
                          type="file"
                          accept=".pdf,.doc,.docx,image/*"
                          onChange={(event) => {
                            const file = event.target.files?.[0] ?? null;
                            setApplicationCvFiles((prev) => ({ ...prev, [job.id]: file }));
                          }}
                        />
                      </Field>
                    )}
                    <ReportButton targetType="JOB" targetId={job.id} targetName={job.title} />
                    {viewJob}
                    <Button
                      type="button"
                      disabled={isApplied || isApplying}
                      onClick={() => handleApply(job)}
                    >
                      {isApplied ? t('Applied') : isApplying ? t('Applying...') : t('Apply')}
                    </Button>
                  </div>
                )}
                {canViewApplicants && (
                  <div className="flex flex-wrap items-end gap-2">
                    {viewJob}
                    <Button variant="outline" type="button" onClick={() => openForm(job)}>
                      {t('Edit')}
                    </Button>
                    {job.status !== 'HIDDEN' && (
                      <Button variant="outline"
                        type="button"
                        disabled={busyActionId === job.id}
                        onClick={() => handleToggleJobStatus(job)}
                      >
                        {job.status === 'OPEN' ? t('Close job') : t('Reopen job')}
                      </Button>
                    )}
                    <Button variant="outline"
                      type="button"
                      disabled={busyActionId === job.id}
                      onClick={() => handleDeleteJob(job)}
                    >
                      {t('Delete')}
                    </Button>
                  </div>
                )}
                {!canApply && !canViewApplicants && <div className="flex flex-wrap gap-2">{viewJob}</div>}
              </article>
            );
          })}
          <LoadMore
            meta={jobsMeta}
            shown={jobs.length}
            loading={loading}
            onMore={() => loadJobs(searchedFilters, (jobsMeta?.page ?? 0) + 1)}
          />
        </section>
        )}

        {canCreate && (
          // Phones: the form comes first on the list (as before), after the job on a job page.
          <aside className={`flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 ${jobId ? '' : 'order-first lg:order-none'}`}>
            {jobForm}
          </aside>
        )}

        {showAds && !adsError && (
          <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20">
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3>{t('Paid Advertisements')}</h3>
                  <p className="text-sm text-muted-foreground">{t('Sponsored offers selected for job seekers.')}</p>
                </div>
                <Badge variant="secondary">{t('Sponsored')}</Badge>
              </div>
              <div className="flex flex-col gap-3">
                {adsLoading && <Notice>{t('Loading ads...')}</Notice>}
                {!adsLoading && ads.length === 0 && (
                  <Notice>{t('No sponsored ads available yet.')}</Notice>
                )}
                {ads.map((ad) => (
                  <article key={ad.id} className="overflow-hidden rounded-lg border bg-white">
                    {getAdMediaSource(ad) && (
                      <div className="ad-media">
                        {isVideoAd(ad) ? (
                          <video
                            controls
                            preload="metadata"
                            src={getAdMediaSource(ad)}
                            onError={(event) => {
                              event.currentTarget.closest('.ad-media')?.classList.add('ad-media--empty');
                            }}
                          />
                        ) : (
                          <img
                            src={getAdMediaSource(ad)}
                            alt={ad.adTitle}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.closest('.ad-media')?.classList.add('ad-media--empty');
                            }}
                          />
                        )}
                        <span className="ad-media__fallback">{t('Media unavailable')}</span>
                      </div>
                    )}
                    <div className="flex flex-col gap-2 p-3">
                      <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{ad.companyName}</span>
                      <h4>{ad.adTitle}</h4>
                      <p className="text-sm text-muted-foreground">{ad.adDescription}</p>
                      {ad.cta && normalizeExternalUrl(ad.ctaUrl) && (
                        <a
                          className={buttonVariants({ variant: 'outline' })}
                          href={normalizeExternalUrl(ad.ctaUrl) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {ad.cta}
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {t('Companies can submit paid ads from the Advertise page and confirm payment via WhatsApp.')}
              </p>
            </div>
          </aside>
        )}
      </div>
    </PageContainer>
  );
}
