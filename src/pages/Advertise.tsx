import { FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { createAdRequest, type AdRequestResponse } from '../api/ads';

const WHATSAPP_NUMBER = '+94775802625';

const readFileAsDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
  reader.readAsDataURL(file);
});

interface AdFormState {
  companyName: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  adTitle: string;
  adDescription: string;
  adType: string;
  adGoal: string;
  mediaUrl: string;
  mediaNotes: string;
  cta: string;
  ctaUrl: string;
  viewsPerDay: string;
  minutesPerDay: string;
  startDate: string;
  endDate: string;
}

const initialForm: AdFormState = {
  companyName: '',
  contactPerson: '',
  contactEmail: '',
  contactPhone: '',
  adTitle: '',
  adDescription: '',
  adType: 'Image',
  adGoal: '',
  mediaUrl: '',
  mediaNotes: '',
  cta: '',
  ctaUrl: '',
  viewsPerDay: '',
  minutesPerDay: '',
  startDate: '',
  endDate: ''
};

const buildMessage = (form: AdFormState, requestId?: string, mediaFileName?: string | null) => {
  const lines = [
    'New paid advertisement request',
    requestId ? `Request ID: ${requestId}` : null,
    `Company: ${form.companyName}`,
    `Contact person: ${form.contactPerson}`,
    `Contact email: ${form.contactEmail}`,
    `Contact phone: ${form.contactPhone}`,
    `Ad title: ${form.adTitle}`,
    `Ad description: ${form.adDescription}`,
    `Ad type: ${form.adType}`,
    `Ad goal: ${form.adGoal}`,
    form.mediaUrl ? `Media URL: ${form.mediaUrl}` : 'Media URL: (will share separately)',
    mediaFileName ? `Media file uploaded: ${mediaFileName}` : null,
    form.mediaNotes ? `Media notes: ${form.mediaNotes}` : null,
    form.cta ? `CTA: ${form.cta}` : null,
    form.ctaUrl ? `CTA URL: ${form.ctaUrl}` : null,
    form.viewsPerDay ? `Views per day: ${form.viewsPerDay}` : null,
    form.minutesPerDay ? `Minutes per day: ${form.minutesPerDay}` : null,
    form.startDate ? `Start date: ${form.startDate}` : null,
    form.endDate ? `End date: ${form.endDate}` : null,
    'Payment: Please share payment options and package pricing.'
  ].filter(Boolean) as string[];

  return lines.join('\n');
};

export default function Advertise() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState<AdFormState>(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [requestInfo, setRequestInfo] = useState<AdRequestResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedForm, setSubmittedForm] = useState<AdFormState | null>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [submittedMediaFileName, setSubmittedMediaFileName] = useState<string | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);

  const canAdvertise = user?.role === 'COMPANY' || user?.role === 'ADMIN';

  const hasVisibilityTargets = useMemo(() => {
    return Boolean(form.viewsPerDay.trim() || form.minutesPerDay.trim());
  }, [form.viewsPerDay, form.minutesPerDay]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setRequestInfo(null);

    const formData = new FormData(event.currentTarget as HTMLFormElement);
    const startDate = (formData.get('startDate')?.toString() || form.startDate).trim();
    const endDate = (formData.get('endDate')?.toString() || form.endDate).trim();
    const submittedValues = {
      ...form,
      startDate,
      endDate
    };

    if (!canAdvertise) {
      setError(t('Only job provider accounts can submit advertisements.'));
      return;
    }

    if (!submittedValues.companyName.trim() || !submittedValues.contactPerson.trim() || !submittedValues.contactEmail.trim()) {
      setError(t('Company name, contact person, and contact email are required.'));
      return;
    }

    if (!submittedValues.adTitle.trim() || !submittedValues.adDescription.trim()) {
      setError(t('Ad title and description are required.'));
      return;
    }

    if (!hasVisibilityTargets) {
      setError(t('Provide views per day or minutes per day for visibility.'));
      return;
    }

    if (!submittedValues.startDate || !submittedValues.endDate) {
      setError(t('Start date and end date are required.'));
      return;
    }

    setSubmitting(true);
    const viewsPerDay = submittedValues.viewsPerDay.trim() ? Number(submittedValues.viewsPerDay) : undefined;
    const minutesPerDay = submittedValues.minutesPerDay.trim() ? Number(submittedValues.minutesPerDay) : undefined;

    try {
      const mediaContent = mediaFile ? await readFileAsDataUrl(mediaFile) : undefined;
      const payload = {
        companyName: submittedValues.companyName.trim(),
        contactPerson: submittedValues.contactPerson.trim(),
        contactEmail: submittedValues.contactEmail.trim(),
        contactPhone: submittedValues.contactPhone.trim() || undefined,
        adTitle: submittedValues.adTitle.trim(),
        adDescription: submittedValues.adDescription.trim(),
        adType: submittedValues.adType,
        adGoal: submittedValues.adGoal.trim() || undefined,
        mediaUrl: submittedValues.mediaUrl.trim() || undefined,
        mediaContent,
        mediaNotes: submittedValues.mediaNotes.trim() || undefined,
        cta: submittedValues.cta.trim() || undefined,
        ctaUrl: submittedValues.ctaUrl.trim() || undefined,
        viewsPerDay: Number.isFinite(viewsPerDay) ? viewsPerDay : undefined,
        minutesPerDay: Number.isFinite(minutesPerDay) ? minutesPerDay : undefined,
        startDate: submittedValues.startDate,
        endDate: submittedValues.endDate
      };

      const response = await createAdRequest(payload);
      setSubmittedForm(submittedValues);
      setSubmittedMediaFileName(mediaFile?.name ?? null);
      setRequestInfo(response);
      setSuccess(t('Ad request submitted. An agent will confirm pricing and payment via WhatsApp.'));
      setForm(initialForm);
      setMediaFile(null);
      setFormResetKey((current) => current + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to submit ad request.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="container">
        <div className="panel">
          <h2>{t('Advertise with us')}</h2>
          <p>{t('Login is required to submit paid advertisements.')}</p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link className="button" to="/login">{t('Login')}</Link>
            <Link className="button button--ghost" to="/">{t('Back to Home')}</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!canAdvertise) {
    return (
      <div className="container">
        <div className="panel">
          <h2>{t('Advertise with us')}</h2>
          <p>{t('Only job provider accounts can submit paid advertisements.')}</p>
          <Link className="button button--ghost" to="/jobs">{t('Back to Jobs')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="jobs-header">
        <div>
          <h2>{t('Paid Advertisements')}</h2>
          <p>{t('Submit ad details and an agent will confirm packages and payment via WhatsApp.')}</p>
        </div>
        <div className="jobs-summary">{t('WhatsApp agent: +94 77 000 0000')}</div>
      </div>

      <form className="panel jobs-search" onSubmit={handleSubmit} autoComplete="off">
        {error && <div className="notice notice--error">{t(error)}</div>}
        {success && <div className="notice">{success}</div>}
        <div className="jobs-search__fields">
          <div className="field">
            <label htmlFor="adCompany">{t('Company name')}</label>
            <input
              id="adCompany"
              value={form.companyName}
              onChange={(event) => setForm((prev) => ({ ...prev, companyName: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adContact">{t('Contact person')}</label>
            <input
              id="adContact"
              value={form.contactPerson}
              onChange={(event) => setForm((prev) => ({ ...prev, contactPerson: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adEmail">{t('Contact email')}</label>
            <input
              id="adEmail"
              type="email"
              value={form.contactEmail}
              onChange={(event) => setForm((prev) => ({ ...prev, contactEmail: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adPhone">{t('Contact phone')}</label>
            <input
              id="adPhone"
              value={form.contactPhone}
              onChange={(event) => setForm((prev) => ({ ...prev, contactPhone: event.target.value }))}
              placeholder="+94 7X XXX XXXX"
            />
          </div>
          <div className="field">
            <label htmlFor="adTitle">{t('Ad title')}</label>
            <input
              id="adTitle"
              value={form.adTitle}
              onChange={(event) => setForm((prev) => ({ ...prev, adTitle: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adDescription">{t('Ad description')}</label>
            <textarea
              id="adDescription"
              rows={3}
              value={form.adDescription}
              onChange={(event) => setForm((prev) => ({ ...prev, adDescription: event.target.value }))}
              placeholder={t('Short summary shown to job seekers')}
            />
          </div>
          <div className="field">
            <label htmlFor="adType">{t('Ad type')}</label>
            <select
              id="adType"
              value={form.adType}
              onChange={(event) => setForm((prev) => ({ ...prev, adType: event.target.value }))}
            >
              <option value="Image">{t('Image')}</option>
              <option value="GIF">GIF</option>
              <option value="Video">{t('Video')}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="adGoal">{t('Campaign goal')}</label>
            <input
              id="adGoal"
              value={form.adGoal}
              onChange={(event) => setForm((prev) => ({ ...prev, adGoal: event.target.value }))}
              placeholder={t('Drive applications, brand awareness, event signup')}
            />
          </div>
          <div className="field">
            <label htmlFor="adCta">{t('Call to action')}</label>
            <input
              id="adCta"
              value={form.cta}
              onChange={(event) => setForm((prev) => ({ ...prev, cta: event.target.value }))}
              placeholder={t('Apply now, Learn more')}
            />
          </div>
          <div className="field">
            <label htmlFor="adCtaUrl">{t('Call to action link')}</label>
            <input
              id="adCtaUrl"
              type="url"
              value={form.ctaUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, ctaUrl: event.target.value }))}
              placeholder="https://example.com/apply"
            />
          </div>
          <div className="field">
            <label htmlFor="adMediaUrl">{t('Media URL (optional)')}</label>
            <input
              id="adMediaUrl"
              value={form.mediaUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaUrl: event.target.value }))}
              placeholder={t('Link to image/GIF/video')}
            />
          </div>
          <div className="field">
            <label htmlFor="adMediaFile">{t('Upload media (image/GIF/video)')}</label>
            <input
              id="adMediaFile"
              type="file"
              accept="image/*,video/*"
              onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <div className="field">
            <label htmlFor="adMediaNotes">{t('Media notes')}</label>
            <textarea
              id="adMediaNotes"
              rows={3}
              value={form.mediaNotes}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaNotes: event.target.value }))}
              placeholder={t('File size, format, or design requests')}
            />
          </div>
          <div className="field">
            <label htmlFor="adViews">{t('Views per day')}</label>
            <input
              id="adViews"
              type="number"
              min="0"
              step="1"
              value={form.viewsPerDay}
              onChange={(event) => setForm((prev) => ({ ...prev, viewsPerDay: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adMinutes">{t('Minutes per day')}</label>
            <input
              id="adMinutes"
              type="number"
              min="0"
              step="1"
              value={form.minutesPerDay}
              onChange={(event) => setForm((prev) => ({ ...prev, minutesPerDay: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adStart">{t('Start date')}</label>
            <input
              key={`start-${formResetKey}`}
              id="adStart"
              name="startDate"
              type="date"
              required
              value={form.startDate}
              onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="adEnd">{t('End date')}</label>
            <input
              key={`end-${formResetKey}`}
              id="adEnd"
              name="endDate"
              type="date"
              required
              value={form.endDate}
              onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
            />
          </div>
        </div>
        <div className="jobs-search__actions">
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? t('Submitting...') : t('Submit ad request')}
          </button>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => {
              setForm(initialForm);
              setMediaFile(null);
              setSubmittedForm(null);
              setSubmittedMediaFileName(null);
            }}
          >
            {t('Reset')}
          </button>
        </div>
        {requestInfo && (
          <div className="notice">
            Request ID: {requestInfo.id}. Use the button below to coordinate payment on WhatsApp.
          </div>
        )}
        <div className="jobs-search__actions">
          <a
            className="button button--ghost"
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(submittedForm ?? form, requestInfo?.id, submittedMediaFileName))}`}
            target="_blank"
            rel="noreferrer"
          >
            {t('Contact via WhatsApp')}
          </a>
        </div>
        <p className="notice">
          {t('An agent will confirm pricing, packages, and payment on WhatsApp. You can also attach media directly in the chat.')}
        </p>
      </form>
    </div>
  );
}
