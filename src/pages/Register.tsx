import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { fetchCompanySectors } from '../api/metadata';
import PasswordInput from '../components/PasswordInput';
import { useAuth, IdentifierType, Role } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import Notice from '../components/Notice';

type RegisterRole = 'INDIVIDUAL' | 'COMPANY';

type FieldErrors = Record<string, string>;

const COUNTRY_CODE = '+94';

const getRoleFromLocation = (state: unknown, search: string): RegisterRole => {
  const stateRole = (state as { role?: RegisterRole } | null)?.role;
  const queryRole = new URLSearchParams(search).get('role');
  const normalized = (stateRole ?? queryRole ?? 'INDIVIDUAL').toString().toUpperCase();
  return normalized === 'COMPANY' ? 'COMPANY' : 'INDIVIDUAL';
};

export default function Register() {
  const { user, register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState<RegisterRole>(() => getRoleFromLocation(location.state, location.search));
  const [step, setStep] = useState(0);
  const [account, setAccount] = useState({
    password: '',
    confirmPassword: '',
    identifierType: 'EMAIL' as IdentifierType
  });
  const [individual, setIndividual] = useState({
    firstName: '',
    lastName: '',
    dob: '',
    gender: '',
    email: '',
    phone: '',
    address: '',
    hasDriversLicense: false,
    driversLicenseType: '',
    profession: '',
    preferredCategories: '',
    preferredSectors: '',
    skills: [] as string[]
  });
  const [company, setCompany] = useState({
    companyName: '',
    address: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    bio: '',
    sector: ''
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [companySectors, setCompanySectors] = useState<string[]>([]);

  useEffect(() => {
    const nextRole = getRoleFromLocation(location.state, location.search);
    if (nextRole !== role) {
      setRole(nextRole);
      setStep(0);
      setFieldErrors({});
    }
  }, [location.search, location.state, role]);

  useEffect(() => {
    fetchCompanySectors()
      .then(setCompanySectors)
      .catch((err) => setError((err as Error).message));
  }, []);

  const isValidEmail = (value: string) => /^(?!\s*$)[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const isValidPhone = (value: string) => new RegExp(`^\\${COUNTRY_CODE}[0-9]{9}$`).test(value);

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

  const isAdult = (dob: string) => {
    if (!dob) {
      return false;
    }
    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) {
      return false;
    }
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age -= 1;
    }
    return age >= 18;
  };

  const steps = useMemo(() => {
    if (role === 'INDIVIDUAL') {
      return [t('Personal details'), t('Preferences & professional'), t('Review')];
    }
    return [t('Company details'), t('Review')];
  }, [role, t]);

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

  const validateAccount = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!account.password) {
      errors.password = t('Password is required.');
    } else if (account.password.length < 6) {
      errors.password = t('Password must be at least 6 characters.');
    }
    if (!account.confirmPassword) {
      errors.confirmPassword = t('Confirm password is required.');
    } else if (account.confirmPassword !== account.password) {
      errors.confirmPassword = t('Passwords do not match.');
    }
    return errors;
  };

  const validateIndividualStep1 = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!individual.firstName.trim()) {
      errors.firstName = t('First name is required.');
    }
    if (!individual.lastName.trim()) {
      errors.lastName = t('Last name is required.');
    }
    if (!individual.dob) {
      errors.dob = t('Date of birth is required.');
    } else if (!isAdult(individual.dob)) {
      errors.dob = t('You must be at least 18 years old.');
    }
    if (!individual.gender.trim()) {
      errors.gender = t('Gender is required.');
    }
    if (!individual.email.trim()) {
      errors.email = t('Email is required.');
    } else if (!isValidEmail(individual.email.trim())) {
      errors.email = t('Enter a valid email address.');
    }
    if (!individual.phone.trim()) {
      errors.phone = t('Phone number is required.');
    } else if (!isValidPhone(individual.phone.trim())) {
      errors.phone = t('Enter a valid phone number.');
    }
    if (individual.hasDriversLicense && !individual.driversLicenseType.trim()) {
      errors.driversLicenseType = t('Select a license type.');
    }
    return errors;
  };

  const validateIndividualStep2 = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!individual.profession.trim()) {
      errors.profession = t('Profession is required.');
    }
    if (!individual.preferredCategories.trim()) {
      errors.preferredCategories = t('Preferred categories are required.');
    }
    if (individual.skills.length === 0) {
      errors.skills = t('At least one skill is required.');
    }
    return errors;
  };

  const validateCompanyStep1 = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!company.companyName.trim()) {
      errors.companyName = t('Company name is required.');
    }
    if (!company.address.trim()) {
      errors.address = t('Company address is required.');
    }
    if (!company.contactPerson.trim()) {
      errors.contactPerson = t('Contact person is required.');
    }
    if (!company.contactEmail.trim()) {
      errors.contactEmail = t('Contact email is required.');
    } else if (!isValidEmail(company.contactEmail.trim())) {
      errors.contactEmail = t('Enter a valid email address.');
    }
    if (!company.contactPhone.trim()) {
      errors.contactPhone = t('Contact phone is required.');
    } else if (!isValidPhone(company.contactPhone.trim())) {
      errors.contactPhone = t('Enter a valid phone number.');
    }
    if (!company.sector.trim()) {
      errors.sector = t('Company sector is required.');
    }
    return errors;
  };

  const currentStepValidations = (): FieldErrors => {
    if (step === 0) {
      const accountErrors = validateAccount();
      if (role === 'INDIVIDUAL') {
        return { ...accountErrors, ...validateIndividualStep1() };
      }
      return { ...accountErrors, ...validateCompanyStep1() };
    }
    if (step === 1) {
      return role === 'INDIVIDUAL' ? validateIndividualStep2() : {};
    }
    return {};
  };

  const nextStep = () => {
    const validation = currentStepValidations();
    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }
    setFieldErrors({});
    setStep((prev) => Math.min(prev + 1, steps.length - 1));
    setIsConfirmed(false);
  };

  const previousStep = () => {
    setFieldErrors({});
    setStep((prev) => Math.max(prev - 1, 0));
    setIsConfirmed(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const validation = currentStepValidations();
    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }
    if (step < steps.length - 1) {
      nextStep();
      return;
    }
    if (!isConfirmed) {
      setFieldErrors((prev) => ({ ...prev, confirm: t('Please confirm the details before submitting.') }));
      return;
    }
    setIsSubmitting(true);
    try {
      const username =
        role === 'INDIVIDUAL'
          ? (account.identifierType === 'EMAIL' ? individual.email : individual.phone)
          : (account.identifierType === 'EMAIL' ? company.contactEmail : company.contactPhone);

      await register({
        username,
        password: account.password,
        confirmPassword: account.confirmPassword,
        role: role as Role,
        identifierType: account.identifierType,
        ...(role === 'INDIVIDUAL'
          ? {
              firstName: individual.firstName.trim(),
              lastName: individual.lastName.trim(),
              dob: individual.dob,
              gender: individual.gender,
              email: individual.email.trim(),
              phone: individual.phone.trim(),
              address: individual.address.trim(),
              hasDriversLicense: individual.hasDriversLicense,
              driversLicenseType: individual.driversLicenseType.trim(),
              profession: individual.profession.trim(),
              preferredCategories: individual.preferredCategories.trim(),
              preferredSectors: individual.preferredSectors.trim(),
              skills: individual.skills.join(', ')
            }
          : {
              companyName: company.companyName.trim(),
              address: company.address.trim(),
              contactPerson: company.contactPerson.trim(),
              contactEmail: company.contactEmail.trim(),
              contactPhone: company.contactPhone.trim(),
              bio: company.bio.trim(),
              sector: company.sector.trim()
            })
      });
      navigate('/profile');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <form className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-xs sm:p-8" onSubmit={handleSubmit} noValidate>
        <h2 className="text-2xl font-bold tracking-tight">{t('register')}</h2>
        {error && <Notice error>{t(error)}</Notice>}

        <ol className="flex flex-wrap gap-2">
          {steps.map((label, index) => (
            <li key={label} aria-current={index === step ? 'step' : undefined}>
              <Badge variant={index === step ? 'default' : 'outline'} className="h-7 px-3">
                {index + 1}. {label}
              </Badge>
            </li>
          ))}
        </ol>

        {step === 0 && role === 'INDIVIDUAL' && (
          <>
            <Field>
              <FieldLabel htmlFor="firstName">{t('First name')}</FieldLabel>
              <Input
                id="firstName"
                value={individual.firstName}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, firstName: e.target.value }));
                  clearError('firstName');
                }}
                aria-invalid={!!(fieldErrors.firstName)}
              />
              {fieldErrors.firstName && <FieldError>{fieldErrors.firstName}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="lastName">{t('Last name')}</FieldLabel>
              <Input
                id="lastName"
                value={individual.lastName}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, lastName: e.target.value }));
                  clearError('lastName');
                }}
                aria-invalid={!!(fieldErrors.lastName)}
              />
              {fieldErrors.lastName && <FieldError>{fieldErrors.lastName}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="dob">{t('Date of birth')}</FieldLabel>
              <Input
                id="dob"
                type="date"
                value={individual.dob}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, dob: e.target.value }));
                  clearError('dob');
                }}
                aria-invalid={!!(fieldErrors.dob)}
              />
              {fieldErrors.dob && <FieldError>{fieldErrors.dob}</FieldError>}
            </Field>
            <Field>
              <FieldLabel id="genderLabel">{t('Gender')}</FieldLabel>
              <RadioGroup
                className="flex flex-wrap gap-x-5 gap-y-2 py-1"
                aria-labelledby="genderLabel"
                value={individual.gender}
                onValueChange={(value) => {
                  setIndividual((prev) => ({ ...prev, gender: value }));
                  clearError('gender');
                }}
              >
                {(['Male', 'Female', 'Other'] as const).map((option) => (
                  <div key={option} className="flex items-center gap-2">
                    <RadioGroupItem id={`gender-${option}`} value={option} />
                    <Label htmlFor={`gender-${option}`} className="font-normal">{t(option)}</Label>
                  </div>
                ))}
              </RadioGroup>
              {fieldErrors.gender && <FieldError>{fieldErrors.gender}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="email">{t('Email')}</FieldLabel>
              <Input
                id="email"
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
              <FieldLabel htmlFor="phone">{t('Phone')}</FieldLabel>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)] sm:items-center">
                <NativeSelect className="w-full" value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
                  <NativeSelectOption value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</NativeSelectOption>
                </NativeSelect>
                <Input
                  id="phone"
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
              <FieldLabel htmlFor="address">{t('Address')}</FieldLabel>
              <Input
                id="address"
                value={individual.address}
                onChange={(e) => setIndividual((prev) => ({ ...prev, address: e.target.value }))}
              />
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                id="hasDriversLicense"
                checked={individual.hasDriversLicense}
                onCheckedChange={(value) => {
                  const checked = value === true;
                  setIndividual((prev) => ({
                    ...prev,
                    hasDriversLicense: checked,
                    driversLicenseType: checked ? prev.driversLicenseType : ''
                  }));
                  clearError('driversLicenseType');
                }}
              />
              <FieldLabel htmlFor="hasDriversLicense" className="font-normal">{t('Has valid driver’s license')}</FieldLabel>
            </Field>
            {individual.hasDriversLicense && (
              <Field>
                <FieldLabel htmlFor="licenseType">{t('License type')}</FieldLabel>
                <NativeSelect className="w-full"
                  id="licenseType"
                  value={individual.driversLicenseType}
                  onChange={(e) => {
                    setIndividual((prev) => ({ ...prev, driversLicenseType: e.target.value }));
                    clearError('driversLicenseType');
                  }}
                  aria-invalid={!!(fieldErrors.driversLicenseType)}
                >
                  <NativeSelectOption value="">{t('Select')}</NativeSelectOption>
                  <NativeSelectOption value="LIGHT">{t('Light vehicle')}</NativeSelectOption>
                  <NativeSelectOption value="HEAVY">{t('Heavy vehicle')}</NativeSelectOption>
                </NativeSelect>
                {fieldErrors.driversLicenseType && (
                  <FieldError>{fieldErrors.driversLicenseType}</FieldError>
                )}
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="identifier">{t('identifier')}</FieldLabel>
              <NativeSelect className="w-full"
                id="identifier"
                value={account.identifierType}
                onChange={(e) => setAccount((prev) => ({ ...prev, identifierType: e.target.value as IdentifierType }))}
              >
                <NativeSelectOption value="EMAIL">{t('Email')}</NativeSelectOption>
                <NativeSelectOption value="PHONE">{t('Phone')}</NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="password">{t('password')}</FieldLabel>
              <PasswordInput
                id="password"
                value={account.password}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, password: e.target.value }));
                  clearError('password');
                }}
                aria-invalid={!!(fieldErrors.password)}
              />
              {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="confirmPassword">{t('Confirm password')}</FieldLabel>
              <PasswordInput
                id="confirmPassword"
                value={account.confirmPassword}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, confirmPassword: e.target.value }));
                  clearError('confirmPassword');
                }}
                aria-invalid={!!(fieldErrors.confirmPassword)}
              />
              {fieldErrors.confirmPassword && (
                <FieldError>{fieldErrors.confirmPassword}</FieldError>
              )}
            </Field>
          </>
        )}

        {step === 0 && role === 'COMPANY' && (
          <>
            <Field>
              <FieldLabel htmlFor="companyName">{t('Company name')}</FieldLabel>
              <Input
                id="companyName"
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
              <FieldLabel htmlFor="companyAddress">{t('Company address')}</FieldLabel>
              <Input
                id="companyAddress"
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
              <FieldLabel htmlFor="contactPerson">{t('Contact person')}</FieldLabel>
              <Input
                id="contactPerson"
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
              <FieldLabel htmlFor="contactEmail">{t('Contact email')}</FieldLabel>
              <Input
                id="contactEmail"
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
              <FieldLabel htmlFor="contactPhone">{t('Contact phone')}</FieldLabel>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)] sm:items-center">
                <NativeSelect className="w-full" value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
                  <NativeSelectOption value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</NativeSelectOption>
                </NativeSelect>
                <Input
                  id="contactPhone"
                  placeholder="7x xxx xxxx"
                  inputMode="numeric"
                  value={getLocalPhone(company.contactPhone)}
                  onChange={(e) => {
                    setCompany((prev) => ({ ...prev, contactPhone: toFullPhone(e.target.value) }));
                    clearError('contactPhone');
                  }}
                  aria-invalid={!!(fieldErrors.contactPhone)}
                />
              </div>
              {fieldErrors.contactPhone && <FieldError>{fieldErrors.contactPhone}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="companyBio">{t('Company bio')}</FieldLabel>
              <Textarea
                id="companyBio"
                value={company.bio}
                onChange={(e) => setCompany((prev) => ({ ...prev, bio: e.target.value }))}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="companySector">{t('Company sector')}</FieldLabel>
              <NativeSelect className="w-full"
                id="companySector"
                value={company.sector}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, sector: e.target.value }));
                  clearError('sector');
                }}
                aria-invalid={!!(fieldErrors.sector)}
              >
                <NativeSelectOption value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</NativeSelectOption>
                {companySectors.map((sector) => (
                  <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
                ))}
              </NativeSelect>
              {fieldErrors.sector && <FieldError>{fieldErrors.sector}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="identifier">{t('identifier')}</FieldLabel>
              <NativeSelect className="w-full"
                id="identifier"
                value={account.identifierType}
                onChange={(e) => setAccount((prev) => ({ ...prev, identifierType: e.target.value as IdentifierType }))}
              >
                <NativeSelectOption value="EMAIL">{t('Email')}</NativeSelectOption>
                <NativeSelectOption value="PHONE">{t('Phone')}</NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="password">{t('password')}</FieldLabel>
              <PasswordInput
                id="password"
                value={account.password}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, password: e.target.value }));
                  clearError('password');
                }}
                aria-invalid={!!(fieldErrors.password)}
              />
              {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="confirmPassword">{t('Confirm password')}</FieldLabel>
              <PasswordInput
                id="confirmPassword"
                value={account.confirmPassword}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, confirmPassword: e.target.value }));
                  clearError('confirmPassword');
                }}
                aria-invalid={!!(fieldErrors.confirmPassword)}
              />
              {fieldErrors.confirmPassword && (
                <FieldError>{fieldErrors.confirmPassword}</FieldError>
              )}
            </Field>
          </>
        )}

        {step === 1 && role === 'INDIVIDUAL' && (
          <>
            <Field>
              <FieldLabel htmlFor="profession">{t('Profession')}</FieldLabel>
              <Input
                id="profession"
                value={individual.profession}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, profession: e.target.value }));
                  clearError('profession');
                }}
                aria-invalid={!!(fieldErrors.profession)}
              />
              {fieldErrors.profession && <FieldError>{fieldErrors.profession}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="preferredCategories">{t('Preferred categories')}</FieldLabel>
              <Input
                id="preferredCategories"
                value={individual.preferredCategories}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, preferredCategories: e.target.value }));
                  clearError('preferredCategories');
                }}
                aria-invalid={!!(fieldErrors.preferredCategories)}
              />
              {fieldErrors.preferredCategories && <FieldError>{fieldErrors.preferredCategories}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="preferredSectors">{t('Preferred sectors')}</FieldLabel>
              <NativeSelect className="w-full"
                id="preferredSectors"
                value={individual.preferredSectors}
                onChange={(e) => setIndividual((prev) => ({ ...prev, preferredSectors: e.target.value }))}
              >
                <NativeSelectOption value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</NativeSelectOption>
                {companySectors.map((sector) => (
                  <NativeSelectOption key={sector} value={sector}>{sector}</NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="skills">{t('Skills')}</FieldLabel>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <Input
                  id="skills"
                  placeholder={t('Add a skill and press Enter')}
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') {
                      return;
                    }
                    e.preventDefault();
                    const cleaned = skillDraft.trim();
                    if (!cleaned) {
                      return;
                    }
                    const exists = individual.skills.some((skill) => skill.toLowerCase() === cleaned.toLowerCase());
                    if (exists) {
                      setSkillDraft('');
                      return;
                    }
                    setIndividual((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
                    setSkillDraft('');
                    clearError('skills');
                  }}
                  aria-invalid={!!(fieldErrors.skills)}
                />
                <Button variant="outline"
                  type="button"
                  onClick={() => {
                    const cleaned = skillDraft.trim();
                    if (!cleaned) {
                      return;
                    }
                    const exists = individual.skills.some((skill) => skill.toLowerCase() === cleaned.toLowerCase());
                    if (exists) {
                      setSkillDraft('');
                      return;
                    }
                    setIndividual((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
                    setSkillDraft('');
                    clearError('skills');
                  }}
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
              {fieldErrors.skills && <FieldError>{fieldErrors.skills}</FieldError>}
            </Field>
          </>
        )}

        {step === steps.length - 1 && (
          <div className="flex flex-col gap-5 rounded-xl border bg-white p-5">
            <div className="flex flex-col gap-1 border-b pb-3 [&>p]:text-xs [&>p]:font-semibold [&>p]:tracking-wider [&>p]:text-muted-foreground [&>p]:uppercase [&>h3]:text-lg [&>h3]:font-semibold">
              <p>{t('Review')}</p>
              <h3>{t('Confirm your details')}</h3>
            </div>
            {role === 'INDIVIDUAL' ? (
              <div className="overflow-hidden rounded-lg border">
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('First name')}</span>
                  <span>{individual.firstName}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Last name')}</span>
                  <span>{individual.lastName}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Date of birth')}</span>
                  <span>{individual.dob}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Gender')}</span>
                  <span>{individual.gender}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Email')}</span>
                  <span>{individual.email}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Phone')}</span>
                  <span>{individual.phone}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Address')}</span>
                  <span>{individual.address || '—'}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Driver’s license')}</span>
                  <span>{individual.hasDriversLicense ? t('Yes') : t('No')}</span>
                </div>
                {individual.hasDriversLicense && (
                  <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('License type')}</span>
                    <span>{individual.driversLicenseType || '—'}</span>
                  </div>
                )}
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Profession')}</span>
                  <span>{individual.profession}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Preferred categories')}</span>
                  <span>{individual.preferredCategories}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Preferred sectors')}</span>
                  <span>{individual.preferredSectors || '—'}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Skills')}</span>
                  <span>{individual.skills.length > 0 ? individual.skills.join(', ') : '—'}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Identifier')}</span>
                  <span>{account.identifierType}</span>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border">
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Company name')}</span>
                  <span>{company.companyName}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Address')}</span>
                  <span>{company.address}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Contact person')}</span>
                  <span>{company.contactPerson}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Contact email')}</span>
                  <span>{company.contactEmail}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Contact phone')}</span>
                  <span>{company.contactPhone}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Company bio')}</span>
                  <span>{company.bio || '—'}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Sector')}</span>
                  <span>{company.sector}</span>
                </div>
                <div className="grid gap-1 border-b bg-white px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(150px,0.35fr)_minmax(0,1fr)] sm:gap-4 [&>span:last-child]:font-medium [&>span:last-child]:break-words">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('Identifier')}</span>
                  <span>{account.identifierType}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={step === steps.length - 1 ? 'flex flex-col gap-3' : 'flex flex-col-reverse gap-3 sm:flex-row sm:justify-end'}>
          {step < steps.length - 1 ? (
            <>
              {step > 0 && (
                <Button variant="outline" type="button" onClick={previousStep}>
                  {t('Back')}
                </Button>
              )}
              <Button type="button" onClick={nextStep}>
                {t('Next')}
              </Button>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
                <div className="inline-flex items-center gap-2 font-medium">
                  <Checkbox
                    id="confirmDetails"
                    checked={isConfirmed}
                    onCheckedChange={(value) => {
                      setIsConfirmed(value === true);
                      clearError('confirm');
                    }}
                  />
                  <Label htmlFor="confirmDetails">I confirm the details are correct.</Label>
                </div>
                {fieldErrors.confirm && <FieldError>{fieldErrors.confirm}</FieldError>}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <Button variant="outline" type="button" onClick={previousStep}>
                  {t('Back')}
                </Button>
                <Button type="submit" disabled={isSubmitting || !isConfirmed}>
                  {t('Confirm registration')}
                </Button>
              </div>
            </>
          )}
        </div>
      </form>
    </main>
  );
}
