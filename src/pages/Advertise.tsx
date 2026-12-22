import { FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { createAdRequest, type AdRequestResponse } from '../api/ads';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { GateCard, PageContainer, PageHeader } from '../components/Page';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import Notice from '../components/Notice';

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

  if (!user || !canAdvertise) {
    return (
      <GateCard
        title={t('Advertise with us')}
        message={!user
          ? t('Login is required to submit paid advertisements.')
          : t('Only job provider accounts can submit paid advertisements.')}
      >
        {!user ? (
          <>
            <Button asChild><Link to="/login" state={{ from: '/advertise' }}>{t('Login')}</Link></Button>
            <Button asChild variant="outline"><Link to="/">{t('Back to Home')}</Link></Button>
          </>
        ) : (
          <Button asChild variant="outline"><Link to="/jobs">{t('Back to Jobs')}</Link></Button>
        )}
      </GateCard>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('Paid Advertisements')}
        description={t('Submit ad details and an agent will confirm packages and payment via WhatsApp.')}
        aside={t('WhatsApp agent: +94 77 000 0000')}
      />

      <Card>
        <CardContent>
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} autoComplete="off">
        {error && <Notice error>{t(error)}</Notice>}
        {success && <Notice>{success}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="adCompany">{t('Company name')}</FieldLabel>
            <Input
              id="adCompany"
              value={form.companyName}
              onChange={(event) => setForm((prev) => ({ ...prev, companyName: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adContact">{t('Contact person')}</FieldLabel>
            <Input
              id="adContact"
              value={form.contactPerson}
              onChange={(event) => setForm((prev) => ({ ...prev, contactPerson: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adEmail">{t('Contact email')}</FieldLabel>
            <Input
              id="adEmail"
              type="email"
              value={form.contactEmail}
              onChange={(event) => setForm((prev) => ({ ...prev, contactEmail: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adPhone">{t('Contact phone')}</FieldLabel>
            <Input
              id="adPhone"
              value={form.contactPhone}
              onChange={(event) => setForm((prev) => ({ ...prev, contactPhone: event.target.value }))}
              placeholder="+94 7X XXX XXXX"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adTitle">{t('Ad title')}</FieldLabel>
            <Input
              id="adTitle"
              value={form.adTitle}
              onChange={(event) => setForm((prev) => ({ ...prev, adTitle: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adDescription">{t('Ad description')}</FieldLabel>
            <Textarea
              id="adDescription"
              rows={3}
              value={form.adDescription}
              onChange={(event) => setForm((prev) => ({ ...prev, adDescription: event.target.value }))}
              placeholder={t('Short summary shown to job seekers')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adType">{t('Ad type')}</FieldLabel>
            <NativeSelect className="w-full"
              id="adType"
              value={form.adType}
              onChange={(event) => setForm((prev) => ({ ...prev, adType: event.target.value }))}
            >
              <NativeSelectOption value="Image">{t('Image')}</NativeSelectOption>
              <NativeSelectOption value="GIF">GIF</NativeSelectOption>
              <NativeSelectOption value="Video">{t('Video')}</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="adGoal">{t('Campaign goal')}</FieldLabel>
            <Input
              id="adGoal"
              value={form.adGoal}
              onChange={(event) => setForm((prev) => ({ ...prev, adGoal: event.target.value }))}
              placeholder={t('Drive applications, brand awareness, event signup')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adCta">{t('Call to action')}</FieldLabel>
            <Input
              id="adCta"
              value={form.cta}
              onChange={(event) => setForm((prev) => ({ ...prev, cta: event.target.value }))}
              placeholder={t('Apply now, Learn more')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adCtaUrl">{t('Call to action link')}</FieldLabel>
            <Input
              id="adCtaUrl"
              type="url"
              value={form.ctaUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, ctaUrl: event.target.value }))}
              placeholder="https://example.com/apply"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adMediaUrl">{t('Media URL (optional)')}</FieldLabel>
            <Input
              id="adMediaUrl"
              value={form.mediaUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaUrl: event.target.value }))}
              placeholder={t('Link to image/GIF/video')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adMediaFile">{t('Upload media (image/GIF/video)')}</FieldLabel>
            <Input
              id="adMediaFile"
              type="file"
              accept="image/*,video/*"
              onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adMediaNotes">{t('Media notes')}</FieldLabel>
            <Textarea
              id="adMediaNotes"
              rows={3}
              value={form.mediaNotes}
              onChange={(event) => setForm((prev) => ({ ...prev, mediaNotes: event.target.value }))}
              placeholder={t('File size, format, or design requests')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adViews">{t('Views per day')}</FieldLabel>
            <Input
              id="adViews"
              type="number"
              min="0"
              step="1"
              value={form.viewsPerDay}
              onChange={(event) => setForm((prev) => ({ ...prev, viewsPerDay: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adMinutes">{t('Minutes per day')}</FieldLabel>
            <Input
              id="adMinutes"
              type="number"
              min="0"
              step="1"
              value={form.minutesPerDay}
              onChange={(event) => setForm((prev) => ({ ...prev, minutesPerDay: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adStart">{t('Start date')}</FieldLabel>
            <Input
              key={`start-${formResetKey}`}
              id="adStart"
              name="startDate"
              type="date"
              required
              value={form.startDate}
              onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="adEnd">{t('End date')}</FieldLabel>
            <Input
              key={`end-${formResetKey}`}
              id="adEnd"
              name="endDate"
              type="date"
              required
              value={form.endDate}
              onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? t('Submitting...') : t('Submit ad request')}
          </Button>
          <Button variant="outline"
            type="button"
            onClick={() => {
              setForm(initialForm);
              setMediaFile(null);
              setSubmittedForm(null);
              setSubmittedMediaFileName(null);
            }}
          >
            {t('Reset')}
          </Button>
        </div>
        {requestInfo && (
          <Notice>
            Request ID: {requestInfo.id}. Use the button below to coordinate payment on WhatsApp.
          </Notice>
        )}
        <div className="flex flex-wrap gap-2">
          <a
            className={buttonVariants({ variant: 'outline' })}
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(submittedForm ?? form, requestInfo?.id, submittedMediaFileName))}`}
            target="_blank"
            rel="noreferrer"
          >
            {t('Contact via WhatsApp')}
          </a>
        </div>
        <p className="text-sm text-muted-foreground">
          {t('An agent will confirm pricing, packages, and payment on WhatsApp. You can also attach media directly in the chat.')}
        </p>
      </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
