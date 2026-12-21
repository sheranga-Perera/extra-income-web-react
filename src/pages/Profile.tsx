import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchProfile,
  saveProfile,
  type CompanyProfilePayload,
  type IndividualProfilePayload
} from '../api/profile';
import { fetchCompanySectors } from '../api/metadata';
import { useAuth } from '../context/AuthContext';

const LICENSE_LABELS: Record<string, string> = { LIGHT: 'Light vehicle', HEAVY: 'Heavy vehicle' };

import { useI18n } from '../context/I18nContext';
import MyReports from '../components/MyReports';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import Notice from '../components/Notice';
import { PageContainer } from '../components/Page';

const COUNTRY_CODE = '+94';

const readFileAsDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
  reader.readAsDataURL(file);
});

const parseSkills = (value: string) => value
  .split(',')
  .map((skill) => skill.trim())
  .filter((skill) => skill.length > 0);

interface IndividualState {
  profilePicture: string;
  fullName: string;
  phone: string;
  location: string;
  bio: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  email: string;
  address: string;
  nicFront: string;
  nicBack: string;
  hasDriversLicense: boolean;
  driversLicenseType: string;
  profession: string;
  preferredCategories: string;
  preferredSectors: string;
  skills: string[];
}

interface CompanyState {
  profilePicture: string;
  companyName: string;
  registrationNumber: string;
  contactPerson: string;
  contactEmail: string;
  phone: string;
  address: string;
  website: string;
  bio: string;
  sector: string;
  legalDocs: string[];
}

export default function Profile() {
  const { user, token, refresh } = useAuth();
  const { t, formatDate } = useI18n();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const [individual, setIndividual] = useState<IndividualState>({
    profilePicture: '',
    fullName: '',
    phone: '',
    location: '',
    bio: '',
    firstName: '',
    lastName: '',
    dob: '',
    gender: '',
    email: '',
    address: '',
    nicFront: '',
    nicBack: '',
    hasDriversLicense: false,
    driversLicenseType: '',
    profession: '',
    preferredCategories: '',
    preferredSectors: '',
    skills: []
  });

  const [company, setCompany] = useState<CompanyState>({
    profilePicture: '',
    companyName: '',
    registrationNumber: '',
    contactPerson: '',
    contactEmail: '',
    phone: '',
    address: '',
    website: '',
    bio: '',
    sector: '',
    legalDocs: []
  });
  const [individualNicFrontFile, setIndividualNicFrontFile] = useState<File | null>(null);
  const [individualNicBackFile, setIndividualNicBackFile] = useState<File | null>(null);
  const [companyLegalDocFiles, setCompanyLegalDocFiles] = useState<File[]>([]);
  const [skillDraft, setSkillDraft] = useState('');
  const [nicPreview, setNicPreview] = useState<{ title: string; src: string } | null>(null);
  const [nicFrontInputKey, setNicFrontInputKey] = useState(0);
  const [nicBackInputKey, setNicBackInputKey] = useState(0);
  const [legalDocsInputKey, setLegalDocsInputKey] = useState(0);
  const [companySectors, setCompanySectors] = useState<string[]>([]);

  const role = user?.role;

  const isValidEmail = (value: string) => /^(?!\s*$)[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const isValidPhone = (value: string) => new RegExp(`^\\${COUNTRY_CODE}[0-9]{9}$`).test(value);
  const isValidUrl = (value: string) => {
    if (!value) {
      return true;
    }
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const getLocalPhone = (value: string) => {
    if (!value) {
      return '';
    }
    return value.startsWith(COUNTRY_CODE) ? value.slice(COUNTRY_CODE.length) : value.replace(/\D/g, '');
  };

  const toFullPhone = (local: string) => {
    const digits = local.replace(/\D/g, '');
    const normalized = digits.startsWith('0') ? digits.slice(1) : digits;
    return normalized ? `${COUNTRY_CODE}${normalized}` : '';
  };

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const applyCompanyProfile = useCallback((profile: CompanyProfilePayload) => {
    setCompany({
      profilePicture: profile.profilePicture ?? '',
      companyName: profile.companyName ?? '',
      registrationNumber: profile.registrationNumber ?? '',
      contactPerson: profile.contactPerson ?? '',
      contactEmail: profile.contactEmail ?? '',
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      website: profile.website ?? '',
      bio: profile.bio ?? '',
      sector: profile.sector ?? '',
      legalDocs: profile.legalDocs ?? []
    });
  }, []);

  const applyIndividualProfile = useCallback((profile: IndividualProfilePayload) => {
    setIndividual({
      profilePicture: profile.profilePicture ?? '',
      fullName: profile.fullName ?? '',
      phone: profile.phone ?? '',
      location: profile.location ?? '',
      bio: profile.bio ?? '',
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      dob: profile.dob ?? '',
      gender: profile.gender ?? '',
      email: profile.email ?? '',
      address: profile.address ?? '',
      nicFront: profile.nicFront ?? '',
      nicBack: profile.nicBack ?? '',
      hasDriversLicense: profile.hasDriversLicense ?? false,
      driversLicenseType: profile.driversLicenseType ?? '',
      profession: profile.profession ?? '',
      preferredCategories: profile.preferredCategories ?? '',
      preferredSectors: profile.preferredSectors ?? '',
      skills: profile.skills ? parseSkills(profile.skills) : []
    });
  }, []);

  const loadProfile = useCallback(async () => {
    if (!token || !role) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchProfile(role);
      if (role === 'COMPANY') {
        applyCompanyProfile(data as CompanyProfilePayload);
      } else {
        applyIndividualProfile(data as IndividualProfilePayload);
      }
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [applyCompanyProfile, applyIndividualProfile, role, token]);

  const validateProfile = () => {
    const errors: Record<string, string> = {};
    if (role === 'COMPANY') {
      if (!company.companyName.trim()) {
        errors.companyName = t('Company name is required.');
      }
      if (!company.contactPerson.trim()) {
        errors.contactPerson = t('Contact person is required.');
      }
      if (!company.contactEmail.trim()) {
        errors.contactEmail = t('Contact email is required.');
      } else if (!isValidEmail(company.contactEmail.trim())) {
        errors.contactEmail = t('Enter a valid email address.');
      }
      if (!company.phone.trim()) {
        errors.phone = t('Phone number is required.');
      } else if (!isValidPhone(company.phone.trim())) {
        errors.phone = t('Enter a valid phone number.');
      }
      if (!company.address.trim()) {
        errors.address = t('Address is required.');
      }
      if (!isValidUrl(company.website.trim())) {
        errors.website = t('Enter a valid website URL.');
      }
      return errors;
    }

    if (!individual.fullName.trim()) {
      errors.fullName = t('Full name is required.');
    }
    if (individual.email.trim() && !isValidEmail(individual.email.trim())) {
      errors.email = t('Enter a valid email address.');
    }
    if (!individual.phone.trim()) {
      errors.phone = t('Phone number is required.');
    } else if (!isValidPhone(individual.phone.trim())) {
      errors.phone = t('Enter a valid phone number.');
    }
    if (!individual.location.trim()) {
      errors.location = t('Location is required.');
    }
    if (individual.bio.trim().length > 1000) {
      errors.bio = t('Bio must be 1000 characters or fewer.');
    }
    return errors;
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    refresh().catch(() => undefined);
  }, [token, navigate, refresh]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    fetchCompanySectors()
      .then(setCompanySectors)
      .catch((err) => setError((err as Error).message));
  }, []);

  const addSkill = useCallback(() => {
    const cleaned = skillDraft.trim();
    if (!cleaned) {
      return;
    }
    const exists = individual.skills.some((skill) => skill.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      setIndividual((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
    }
    setSkillDraft('');
  }, [individual.skills, skillDraft]);

  // The preview dialog opens from state (not a DialogTrigger), so focus goes back to the opening button by hand.
  const previewOpenerRef = useRef<HTMLElement | null>(null);

  const previewNicImage = useCallback(async (title: string, file: File | null, savedImage: string) => {
    setError(null);
    previewOpenerRef.current = document.activeElement as HTMLElement | null;
    if (file) {
      try {
        setNicPreview({ title, src: await readFileAsDataUrl(file) });
      } catch (err) {
        setError((err as Error).message);
      }
      return;
    }

    if (savedImage) {
      setNicPreview({ title, src: savedImage });
    }
  }, []);

  const form = useMemo(() => {
    if (role === 'COMPANY') {
      return (
        <>
          <Field>
            <FieldLabel htmlFor="profile-field-1">{t('Profile picture')}</FieldLabel>
            <div className="flex flex-wrap items-center gap-4">
              <div className="grid size-22 place-items-center overflow-hidden rounded-full border bg-muted text-2xl font-bold [&>img]:size-full [&>img]:object-cover">
                {company.profilePicture ? (
                  <img src={company.profilePicture} alt={t('Profile')} />
                ) : (
                  <span>{(company.companyName || user?.username || 'C').slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              <div className="grid gap-3">
                <Input id="profile-field-1"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (!file) {
                      return;
                    }
                    readFileAsDataUrl(file)
                      .then((value) => setCompany((prev) => ({ ...prev, profilePicture: value })))
                      .catch((err) => setError((err as Error).message));
                  }}
                />
                {company.profilePicture && (
                  <Button variant="outline"
                    type="button"
                    onClick={() => {
                      setCompany((prev) => ({ ...prev, profilePicture: '' }));
                    }}
                  >
                    {t('Remove')}
                  </Button>
                )}
              </div>
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-2">{t('companyName')}</FieldLabel>
            <Input id="profile-field-2"
              value={company.companyName}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, companyName: e.target.value }));
                clearError('companyName');
              }}
              aria-invalid={!!(fieldErrors.companyName)}
            />
            {fieldErrors.companyName && <FieldError>{fieldErrors.companyName}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-3">{t('registrationNumber')}</FieldLabel>
            <Input id="profile-field-3"
              value={company.registrationNumber}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, registrationNumber: e.target.value }));
                clearError('registrationNumber');
              }}
              aria-invalid={!!(fieldErrors.registrationNumber)}
            />
            {fieldErrors.registrationNumber && <FieldError>{fieldErrors.registrationNumber}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-4">{t('contactPerson')}</FieldLabel>
            <Input id="profile-field-4"
              value={company.contactPerson}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, contactPerson: e.target.value }));
                clearError('contactPerson');
              }}
              aria-invalid={!!(fieldErrors.contactPerson)}
            />
            {fieldErrors.contactPerson && <FieldError>{fieldErrors.contactPerson}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-5">{t('contactEmail')}</FieldLabel>
            <Input id="profile-field-5"
              value={company.contactEmail}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, contactEmail: e.target.value }));
                clearError('contactEmail');
              }}
              aria-invalid={!!(fieldErrors.contactEmail)}
            />
            {fieldErrors.contactEmail && <FieldError>{fieldErrors.contactEmail}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-6">{t('phone')}</FieldLabel>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)] sm:items-center">
              <NativeSelect className="w-full" value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
                <NativeSelectOption value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</NativeSelectOption>
              </NativeSelect>
              <Input id="profile-field-6"
                placeholder="7x xxx xxxx"
                inputMode="numeric"
                value={getLocalPhone(company.phone)}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, phone: toFullPhone(e.target.value) }));
                  clearError('phone');
                }}
                aria-invalid={!!(fieldErrors.phone)}
              />
            </div>
            {fieldErrors.phone && <FieldError>{fieldErrors.phone}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-7">{t('address')}</FieldLabel>
            <Input id="profile-field-7"
              value={company.address}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, address: e.target.value }));
                clearError('address');
              }}
              aria-invalid={!!(fieldErrors.address)}
            />
            {fieldErrors.address && <FieldError>{fieldErrors.address}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-8">{t('website')}</FieldLabel>
            <Input id="profile-field-8"
              value={company.website}
              onChange={(e) => {
                setCompany((prev) => ({ ...prev, website: e.target.value }));
                clearError('website');
              }}
              aria-invalid={!!(fieldErrors.website)}
            />
            {fieldErrors.website && <FieldError>{fieldErrors.website}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-9">{t('Company bio')}</FieldLabel>
            <Textarea id="profile-field-9"
              value={company.bio}
              onChange={(e) => setCompany((prev) => ({ ...prev, bio: e.target.value }))}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-10">{t('Company sector')}</FieldLabel>
            <NativeSelect className="w-full" id="profile-field-10"
              value={company.sector}
              onChange={(e) => setCompany((prev) => ({ ...prev, sector: e.target.value }))}
            >
              <NativeSelectOption value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</NativeSelectOption>
              {company.sector && !companySectors.includes(company.sector) && (
                <NativeSelectOption value={company.sector}>{company.sector}</NativeSelectOption>
              )}
              {companySectors.map((sector) => (
                <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-field-11">{t('Legal documents')}</FieldLabel>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
              <Input id="profile-field-11"
                value={
                  companyLegalDocFiles.length > 0
                    ? t('{count} new file(s) selected', { count: companyLegalDocFiles.length })
                    : company.legalDocs.length > 0
                      ? `${company.legalDocs.length} document(s) uploaded`
                      : t('Not uploaded')
                }
                disabled
              />
              {(company.legalDocs.length > 0 || companyLegalDocFiles.length > 0) && (
                <Button variant="outline"
                  type="button"
                  onClick={() => {
                    setCompany((prev) => ({ ...prev, legalDocs: [] }));
                    setCompanyLegalDocFiles([]);
                    setLegalDocsInputKey((current) => current + 1);
                  }}
                >
                  {t('Remove')}
                </Button>
              )}
            </div>
            <Input
              key={legalDocsInputKey}
              type="file"
              multiple
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                setCompanyLegalDocFiles(files);
              }}
            />
          </Field>
        </>
      );
    }

    return (
      <>
        <Field>
          <FieldLabel htmlFor="profile-field-12">{t('Profile picture')}</FieldLabel>
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid size-22 place-items-center overflow-hidden rounded-full border bg-muted text-2xl font-bold [&>img]:size-full [&>img]:object-cover">
              {individual.profilePicture ? (
                <img src={individual.profilePicture} alt={t('Profile')} />
              ) : (
                <span>{(individual.fullName || user?.username || 'P').slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <div className="grid gap-3">
              <Input id="profile-field-12"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) {
                    return;
                  }
                  readFileAsDataUrl(file)
                    .then((value) => setIndividual((prev) => ({ ...prev, profilePicture: value })))
                    .catch((err) => setError((err as Error).message));
                }}
              />
              {individual.profilePicture && (
                <Button variant="outline"
                  type="button"
                  onClick={() => {
                    setIndividual((prev) => ({ ...prev, profilePicture: '' }));
                  }}
                >
                  {t('Remove')}
                </Button>
              )}
            </div>
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-13">{t('fullName')}</FieldLabel>
          <Input id="profile-field-13"
            value={individual.fullName}
            onChange={(e) => {
              setIndividual((prev) => ({ ...prev, fullName: e.target.value }));
              clearError('fullName');
            }}
            aria-invalid={!!(fieldErrors.fullName)}
          />
          {fieldErrors.fullName && <FieldError>{fieldErrors.fullName}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-14">{t('First name')}</FieldLabel>
          <Input id="profile-field-14"
            value={individual.firstName}
            onChange={(e) => setIndividual((prev) => ({ ...prev, firstName: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-15">{t('Last name')}</FieldLabel>
          <Input id="profile-field-15"
            value={individual.lastName}
            onChange={(e) => setIndividual((prev) => ({ ...prev, lastName: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-16">{t('Date of birth')}</FieldLabel>
          <Input id="profile-field-16"
            type="date"
            value={individual.dob}
            onChange={(e) => setIndividual((prev) => ({ ...prev, dob: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-17">{t('Gender')}</FieldLabel>
          <NativeSelect className="w-full" id="profile-field-17"
            value={individual.gender}
            onChange={(e) => setIndividual((prev) => ({ ...prev, gender: e.target.value }))}
          >
            <NativeSelectOption value="">{t('Select')}</NativeSelectOption>
            <NativeSelectOption value="Male">{t('Male')}</NativeSelectOption>
            <NativeSelectOption value="Female">{t('Female')}</NativeSelectOption>
            <NativeSelectOption value="Other">{t('Other')}</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-18">{t('Email')}</FieldLabel>
          <Input id="profile-field-18"
            value={individual.email}
            onChange={(e) => {
              setIndividual((prev) => ({ ...prev, email: e.target.value }));
              clearError('email');
            }}
            aria-invalid={!!(fieldErrors.email)}
          />
          {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-19">{t('phone')}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)] sm:items-center">
            <NativeSelect className="w-full" value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
              <NativeSelectOption value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</NativeSelectOption>
            </NativeSelect>
            <Input id="profile-field-19"
              placeholder="7x xxx xxxx"
              inputMode="numeric"
              value={getLocalPhone(individual.phone)}
              onChange={(e) => {
                setIndividual((prev) => ({ ...prev, phone: toFullPhone(e.target.value) }));
                clearError('phone');
              }}
              aria-invalid={!!(fieldErrors.phone)}
            />
          </div>
          {fieldErrors.phone && <FieldError>{fieldErrors.phone}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-20">{t('Address')}</FieldLabel>
          <Input id="profile-field-20"
            value={individual.address}
            onChange={(e) => setIndividual((prev) => ({ ...prev, address: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-21">{t('NIC front')}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
            <Input id="profile-field-21" value={individualNicFrontFile?.name ?? (individual.nicFront ? t('Uploaded') : t('Not uploaded'))} disabled />
            <Button variant="outline"
              type="button"
              disabled={!individual.nicFront && !individualNicFrontFile}
              onClick={() => previewNicImage(t('NIC front'), individualNicFrontFile, individual.nicFront)}
            >
              {t('Preview')}
            </Button>
            {(individual.nicFront || individualNicFrontFile) && (
              <Button variant="outline"
                type="button"
                onClick={() => {
                  setIndividual((prev) => ({ ...prev, nicFront: '' }));
                  setIndividualNicFrontFile(null);
                  setNicFrontInputKey((current) => current + 1);
                }}
              >
                {t('Remove')}
              </Button>
            )}
          </div>
          <Input
            key={nicFrontInputKey}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setIndividualNicFrontFile(file);
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-22">{t('NIC back')}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
            <Input id="profile-field-22" value={individualNicBackFile?.name ?? (individual.nicBack ? t('Uploaded') : t('Not uploaded'))} disabled />
            <Button variant="outline"
              type="button"
              disabled={!individual.nicBack && !individualNicBackFile}
              onClick={() => previewNicImage(t('NIC back'), individualNicBackFile, individual.nicBack)}
            >
              {t('Preview')}
            </Button>
            {(individual.nicBack || individualNicBackFile) && (
              <Button variant="outline"
                type="button"
                onClick={() => {
                  setIndividual((prev) => ({ ...prev, nicBack: '' }));
                  setIndividualNicBackFile(null);
                  setNicBackInputKey((current) => current + 1);
                }}
              >
                {t('Remove')}
              </Button>
            )}
          </div>
          <Input
            key={nicBackInputKey}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setIndividualNicBackFile(file);
            }}
          />
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            id="profileHasDriversLicense"
            checked={individual.hasDriversLicense}
            onCheckedChange={(value) => {
              const checked = value === true;
              setIndividual((prev) => ({
                ...prev,
                hasDriversLicense: checked,
                driversLicenseType: checked ? prev.driversLicenseType : ''
              }));
            }}
          />
          <FieldLabel htmlFor="profileHasDriversLicense" className="font-normal">{t('Has valid driver’s license')}</FieldLabel>
        </Field>
        {individual.hasDriversLicense && (
          <Field>
            <FieldLabel htmlFor="profile-field-23">{t('License type')}</FieldLabel>
            <NativeSelect className="w-full" id="profile-field-23"
              value={individual.driversLicenseType}
              onChange={(e) => setIndividual((prev) => ({ ...prev, driversLicenseType: e.target.value }))}
            >
              <NativeSelectOption value="">{t('Select')}</NativeSelectOption>
              <NativeSelectOption value="LIGHT">{t('Light vehicle')}</NativeSelectOption>
              <NativeSelectOption value="HEAVY">{t('Heavy vehicle')}</NativeSelectOption>
            </NativeSelect>
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor="profile-field-24">{t('location')}</FieldLabel>
          <Input id="profile-field-24"
            value={individual.location}
            onChange={(e) => {
              setIndividual((prev) => ({ ...prev, location: e.target.value }));
              clearError('location');
            }}
            aria-invalid={!!(fieldErrors.location)}
          />
          {fieldErrors.location && <FieldError>{fieldErrors.location}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-25">{t('Profession')}</FieldLabel>
          <Input id="profile-field-25"
            value={individual.profession}
            onChange={(e) => setIndividual((prev) => ({ ...prev, profession: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-26">{t('Preferred categories')}</FieldLabel>
          <Input id="profile-field-26"
            value={individual.preferredCategories}
            onChange={(e) => setIndividual((prev) => ({ ...prev, preferredCategories: e.target.value }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-27">{t('Preferred sectors')}</FieldLabel>
          <NativeSelect className="w-full" id="profile-field-27"
            value={individual.preferredSectors}
            onChange={(e) => setIndividual((prev) => ({ ...prev, preferredSectors: e.target.value }))}
          >
            <NativeSelectOption value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</NativeSelectOption>
            {individual.preferredSectors && !companySectors.includes(individual.preferredSectors) && (
              <NativeSelectOption value={individual.preferredSectors}>{individual.preferredSectors}</NativeSelectOption>
            )}
            {companySectors.map((sector) => (
              <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-28">{t('Skills')}</FieldLabel>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <Input id="profile-field-28"
              placeholder={t('Add a skill and press Enter')}
              value={skillDraft}
              onChange={(e) => setSkillDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') {
                  return;
                }
                e.preventDefault();
                addSkill();
              }}
            />
            <Button variant="outline"
              type="button"
              onClick={addSkill}
            >
              {t('Add')}
            </Button>
          </div>
          {individual.skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {individual.skills.map((skill) => (
                <span key={skill} className="inline-flex items-center gap-1 rounded-full border bg-muted/50 py-0.5 pr-1 pl-2.5 text-sm">
                  {skill}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="rounded-full"
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => {
                      setIndividual((prev) => ({
                        ...prev,
                        skills: prev.skills.filter((item) => item !== skill)
                      }));
                    }}
                  >
                    ×
                  </Button>
                </span>
              ))}
            </div>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-field-29">{t('bio')}</FieldLabel>
          <Textarea id="profile-field-29"
            value={individual.bio}
            onChange={(e) => {
              setIndividual((prev) => ({ ...prev, bio: e.target.value }));
              clearError('bio');
            }}
            aria-invalid={!!(fieldErrors.bio)}
          />
          {fieldErrors.bio && <FieldError>{fieldErrors.bio}</FieldError>}
        </Field>
      </>
    );
  }, [
    role,
    company,
    individual,
    t,
    fieldErrors,
    skillDraft,
    addSkill,
    individualNicFrontFile,
    individualNicBackFile,
    companyLegalDocFiles,
    companySectors,
    nicFrontInputKey,
    nicBackInputKey,
    legalDocsInputKey,
    previewNicImage
  ]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !role) {
      return;
    }
    setError(null);
    setNotice(null);
    const validation = validateProfile();
    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }
    try {
      if (role === 'COMPANY') {
        const legalDocs = companyLegalDocFiles.length > 0
          ? await Promise.all(companyLegalDocFiles.map(readFileAsDataUrl))
          : company.legalDocs;

        const saved = await saveProfile(role, {
          ...company,
          legalDocs
        });
        applyCompanyProfile(saved as CompanyProfilePayload);
      } else {
        const nicFront = individualNicFrontFile
          ? await readFileAsDataUrl(individualNicFrontFile)
          : individual.nicFront;
        const nicBack = individualNicBackFile
          ? await readFileAsDataUrl(individualNicBackFile)
          : individual.nicBack;

        const saved = await saveProfile(role, {
          ...individual,
          nicFront,
          nicBack,
          skills: individual.skills.join(', ')
        });
        applyIndividualProfile(saved as IndividualProfilePayload);
      }
      setNotice(t('successSaved'));
      setIsEditing(false);
      setIndividualNicFrontFile(null);
      setIndividualNicBackFile(null);
      setCompanyLegalDocFiles([]);
      setNicPreview(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEditStart = () => {
    setNotice(null);
    setError(null);
    setFieldErrors({});
    setIsEditing(true);
  };

  const handleCancelEdit = async () => {
    setNotice(null);
    setError(null);
    setFieldErrors({});
    setSkillDraft('');
    setNicPreview(null);
    setIndividualNicFrontFile(null);
    setIndividualNicBackFile(null);
    setCompanyLegalDocFiles([]);
    setNicFrontInputKey((current) => current + 1);
    setNicBackInputKey((current) => current + 1);
    setLegalDocsInputKey((current) => current + 1);
    setIsEditing(false);
    await loadProfile();
  };

  const profileHeader = useMemo(() => {
    if (role === 'COMPANY') {
      const name = company.companyName.trim() || user?.username || t('Company');
      return {
        name,
        subtitle: company.sector.trim() || t('Job provider'),
        meta: [company.contactEmail, company.phone, company.website].filter(Boolean),
        image: company.profilePicture
      };
    }

    const name = individual.fullName.trim() || user?.username || t('Profile');
    return {
      name,
      subtitle: individual.profession.trim() || t('Job seeker'),
      meta: [individual.email, individual.phone, individual.location].filter(Boolean),
      image: individual.profilePicture
    };
  }, [role, company, individual, user, t]);

  const profileSections = useMemo(() => {
    if (role === 'COMPANY') {
      return [
        {
          title: t('Company details'),
          items: [
            ['Company name', company.companyName],
            ['Registration number', company.registrationNumber],
            ['Contact person', company.contactPerson],
            ['Contact email', company.contactEmail],
            ['Phone', company.phone],
            ['Address', company.address],
            ['Website', company.website],
            ['Sector', company.sector]
          ]
        },
        {
          title: t('About'),
          items: [['Company bio', company.bio]]
        },
        {
          title: t('Documents'),
          items: [['Legal documents', company.legalDocs.length > 0 ? t('{count} uploaded', { count: company.legalDocs.length }) : t('Not uploaded')]]
        }
      ];
    }

    return [
      {
        title: t('Personal details'),
        items: [
          ['Full name', individual.fullName],
          ['First name', individual.firstName],
          ['Last name', individual.lastName],
          ['Date of birth', formatDate(individual.dob)],
          ['Gender', t(individual.gender)],
          ['Email', individual.email],
          ['Phone', individual.phone],
          ['Location', individual.location],
          ['Address', individual.address]
        ]
      },
      {
        title: t('Work preferences'),
        items: [
          ['Profession', individual.profession],
          ['Preferred categories', individual.preferredCategories],
          ['Preferred sectors', individual.preferredSectors],
          ['Driver’s license', individual.hasDriversLicense ? t('Yes') : t('No')],
          ['License type', t(LICENSE_LABELS[individual.driversLicenseType] ?? individual.driversLicenseType)]
        ]
      },
      {
        title: t('Identity and bio'),
        items: [
          ['NIC front', individual.nicFront ? t('Uploaded') : t('Not uploaded')],
          ['NIC back', individual.nicBack ? t('Uploaded') : t('Not uploaded')],
          ['Skills', individual.skills.length > 0 ? individual.skills.join(', ') : t('Not added')],
          ['Bio', individual.bio]
        ]
      }
    ];
  }, [role, company, individual, t, formatDate]);

  if (!role) {
    return null;
  }

  return (
    <PageContainer className="max-w-5xl">
      {loading && <Notice>{t('Loading...')}</Notice>}
      {notice && <Notice>{notice}</Notice>}
      {error && <Notice error>{t(error)}</Notice>}
      {!loading && !isEditing && (
        <section className="overflow-hidden rounded-2xl border bg-white/90 shadow-sm">
          <div className="grid items-center gap-5 bg-gradient-to-br from-sky-100 via-slate-50 to-amber-100 p-6 sm:grid-cols-[auto_1fr_auto] sm:p-8">
            <div className="grid size-24 place-items-center overflow-hidden rounded-full bg-primary text-3xl font-bold text-primary-foreground [&>img]:size-full [&>img]:object-cover" aria-hidden="true">
              {profileHeader.image ? (
                <img src={profileHeader.image} alt="" />
              ) : (
                profileHeader.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-1 [&>h2]:text-3xl [&>h2]:font-bold [&>p]:font-semibold [&>p]:text-slate-700">
              <h2>{profileHeader.name}</h2>
              <p>{profileHeader.subtitle}</p>
              {profileHeader.meta.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  {profileHeader.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              )}
            </div>
            <Button type="button" onClick={handleEditStart}>
              {t('Edit profile')}
            </Button>
          </div>
          <div className="grid gap-4 p-4 sm:p-6">
            {profileSections.map((section) => (
              <section key={section.title} className="flex flex-col gap-4 rounded-xl border bg-white p-5 [&>h3]:text-lg [&>h3]:font-semibold">
                <h3>{section.title}</h3>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
                  {section.items.map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-1">
                      <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(label)}</span>
                      <span className="break-words">{value || t('Not provided')}</span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
            <MyReports />
          </div>
        </section>
      )}
      {!loading && isEditing && (
        <form className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-xs sm:p-8" onSubmit={handleSubmit}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold tracking-tight">{t('Edit profile')}</h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" type="button" onClick={() => { handleCancelEdit().catch(() => undefined); }}>
                {t('Cancel')}
              </Button>
              <Button type="submit">{t('save')}</Button>
            </div>
          </div>
          {form}
        </form>
      )}
      <Dialog open={!!nicPreview} onOpenChange={(open) => { if (!open) setNicPreview(null); }}>
        <DialogContent
          className="sm:max-w-3xl"
          showCloseButton={false}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            previewOpenerRef.current?.focus();
          }}
        >
          <DialogHeader className="flex-row items-center justify-between gap-4">
            <DialogTitle>{nicPreview?.title}</DialogTitle>
            <DialogClose asChild>
              <Button variant="outline" type="button">{t('Close')}</Button>
            </DialogClose>
          </DialogHeader>
          {nicPreview && (
            <img
              src={nicPreview.src}
              alt={nicPreview.title}
              className="max-h-[68vh] w-full rounded-lg bg-muted object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
