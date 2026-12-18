import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { fetchCompanySectors } from '../api/metadata';
import PasswordInput from '../components/PasswordInput';
import { useAuth, IdentifierType, Role } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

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
    <div className="container">
      <form className="form" onSubmit={handleSubmit}>
        <h2>{t('register')}</h2>
        {error && <div className="notice notice--error">{t(error)}</div>}

        <div className="stepper">
          {steps.map((label, index) => (
            <span
              key={label}
              className={`stepper__step ${index === step ? 'stepper__step--active' : ''}`}
            >
              {index + 1}. {label}
            </span>
          ))}
        </div>

        {step === 0 && role === 'INDIVIDUAL' && (
          <>
            <div className="field">
              <label htmlFor="firstName">{t('First name')}</label>
              <input
                id="firstName"
                value={individual.firstName}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, firstName: e.target.value }));
                  clearError('firstName');
                }}
                className={fieldErrors.firstName ? 'input--error' : undefined}
              />
              {fieldErrors.firstName && <span className="field__error">{fieldErrors.firstName}</span>}
            </div>
            <div className="field">
              <label htmlFor="lastName">{t('Last name')}</label>
              <input
                id="lastName"
                value={individual.lastName}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, lastName: e.target.value }));
                  clearError('lastName');
                }}
                className={fieldErrors.lastName ? 'input--error' : undefined}
              />
              {fieldErrors.lastName && <span className="field__error">{fieldErrors.lastName}</span>}
            </div>
            <div className="field">
              <label htmlFor="dob">{t('Date of birth')}</label>
              <input
                id="dob"
                type="date"
                value={individual.dob}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, dob: e.target.value }));
                  clearError('dob');
                }}
                className={fieldErrors.dob ? 'input--error' : undefined}
              />
              {fieldErrors.dob && <span className="field__error">{fieldErrors.dob}</span>}
            </div>
            <div className="field">
              <label id="genderLabel">{t('Gender')}</label>
              <div className="field__options" role="radiogroup" aria-labelledby="genderLabel">
                <label>
                  <input
                    type="radio"
                    name="gender"
                    value="Male"
                    checked={individual.gender === 'Male'}
                    onChange={(e) => {
                      setIndividual((prev) => ({ ...prev, gender: e.target.value }));
                      clearError('gender');
                    }}
                  />{' '}
                  {t('Male')}
                </label>
                <label>
                  <input
                    type="radio"
                    name="gender"
                    value="Female"
                    checked={individual.gender === 'Female'}
                    onChange={(e) => {
                      setIndividual((prev) => ({ ...prev, gender: e.target.value }));
                      clearError('gender');
                    }}
                  />{' '}
                  {t('Female')}
                </label>
                <label>
                  <input
                    type="radio"
                    name="gender"
                    value="Other"
                    checked={individual.gender === 'Other'}
                    onChange={(e) => {
                      setIndividual((prev) => ({ ...prev, gender: e.target.value }));
                      clearError('gender');
                    }}
                  />{' '}
                  {t('Other')}
                </label>
              </div>
              {fieldErrors.gender && <span className="field__error">{fieldErrors.gender}</span>}
            </div>
            <div className="field">
              <label htmlFor="email">{t('Email')}</label>
              <input
                id="email"
                value={individual.email}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, email: e.target.value }));
                  clearError('email');
                }}
                className={fieldErrors.email ? 'input--error' : undefined}
              />
              {fieldErrors.email && <span className="field__error">{fieldErrors.email}</span>}
            </div>
            <div className="field">
              <label htmlFor="phone">{t('Phone')}</label>
              <div className="phone-input">
                <select value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
                  <option value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</option>
                </select>
                <input
                  id="phone"
                  placeholder="7x xxx xxxx"
                  inputMode="numeric"
                  value={getLocalPhone(individual.phone)}
                  onChange={(e) => {
                    setIndividual((prev) => ({ ...prev, phone: toFullPhone(e.target.value) }));
                    clearError('phone');
                  }}
                  className={fieldErrors.phone ? 'input--error' : undefined}
                />
              </div>
              {fieldErrors.phone && <span className="field__error">{fieldErrors.phone}</span>}
            </div>
            <div className="field">
              <label htmlFor="address">{t('Address')}</label>
              <input
                id="address"
                value={individual.address}
                onChange={(e) => setIndividual((prev) => ({ ...prev, address: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>
                <input
                  type="checkbox"
                  checked={individual.hasDriversLicense}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIndividual((prev) => ({
                      ...prev,
                      hasDriversLicense: checked,
                      driversLicenseType: checked ? prev.driversLicenseType : ''
                    }));
                    clearError('driversLicenseType');
                  }}
                />{' '}
                {t('Has valid driver’s license')}
              </label>
            </div>
            {individual.hasDriversLicense && (
              <div className="field">
                <label htmlFor="licenseType">{t('License type')}</label>
                <select
                  id="licenseType"
                  value={individual.driversLicenseType}
                  onChange={(e) => {
                    setIndividual((prev) => ({ ...prev, driversLicenseType: e.target.value }));
                    clearError('driversLicenseType');
                  }}
                  className={fieldErrors.driversLicenseType ? 'input--error' : undefined}
                >
                  <option value="">{t('Select')}</option>
                  <option value="LIGHT">{t('Light vehicle')}</option>
                  <option value="HEAVY">{t('Heavy vehicle')}</option>
                </select>
                {fieldErrors.driversLicenseType && (
                  <span className="field__error">{fieldErrors.driversLicenseType}</span>
                )}
              </div>
            )}
            <div className="field">
              <label htmlFor="identifier">{t('identifier')}</label>
              <select
                id="identifier"
                value={account.identifierType}
                onChange={(e) => setAccount((prev) => ({ ...prev, identifierType: e.target.value as IdentifierType }))}
              >
                <option value="EMAIL">{t('Email')}</option>
                <option value="PHONE">{t('Phone')}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="password">{t('password')}</label>
              <PasswordInput
                id="password"
                value={account.password}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, password: e.target.value }));
                  clearError('password');
                }}
                className={fieldErrors.password ? 'input--error' : undefined}
              />
              {fieldErrors.password && <span className="field__error">{fieldErrors.password}</span>}
            </div>
            <div className="field">
              <label htmlFor="confirmPassword">{t('Confirm password')}</label>
              <PasswordInput
                id="confirmPassword"
                value={account.confirmPassword}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, confirmPassword: e.target.value }));
                  clearError('confirmPassword');
                }}
                className={fieldErrors.confirmPassword ? 'input--error' : undefined}
              />
              {fieldErrors.confirmPassword && (
                <span className="field__error">{fieldErrors.confirmPassword}</span>
              )}
            </div>
          </>
        )}

        {step === 0 && role === 'COMPANY' && (
          <>
            <div className="field">
              <label htmlFor="companyName">{t('Company name')}</label>
              <input
                id="companyName"
                value={company.companyName}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, companyName: e.target.value }));
                  clearError('companyName');
                }}
                className={fieldErrors.companyName ? 'input--error' : undefined}
              />
              {fieldErrors.companyName && <span className="field__error">{fieldErrors.companyName}</span>}
            </div>
            <div className="field">
              <label htmlFor="companyAddress">{t('Company address')}</label>
              <input
                id="companyAddress"
                value={company.address}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, address: e.target.value }));
                  clearError('address');
                }}
                className={fieldErrors.address ? 'input--error' : undefined}
              />
              {fieldErrors.address && <span className="field__error">{fieldErrors.address}</span>}
            </div>
            <div className="field">
              <label htmlFor="contactPerson">{t('Contact person')}</label>
              <input
                id="contactPerson"
                value={company.contactPerson}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, contactPerson: e.target.value }));
                  clearError('contactPerson');
                }}
                className={fieldErrors.contactPerson ? 'input--error' : undefined}
              />
              {fieldErrors.contactPerson && <span className="field__error">{fieldErrors.contactPerson}</span>}
            </div>
            <div className="field">
              <label htmlFor="contactEmail">{t('Contact email')}</label>
              <input
                id="contactEmail"
                value={company.contactEmail}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, contactEmail: e.target.value }));
                  clearError('contactEmail');
                }}
                className={fieldErrors.contactEmail ? 'input--error' : undefined}
              />
              {fieldErrors.contactEmail && <span className="field__error">{fieldErrors.contactEmail}</span>}
            </div>
            <div className="field">
              <label htmlFor="contactPhone">{t('Contact phone')}</label>
              <div className="phone-input">
                <select value={COUNTRY_CODE} aria-label={t('Country code')} onChange={() => undefined}>
                  <option value={COUNTRY_CODE}>{t('+94 (Sri Lanka)')}</option>
                </select>
                <input
                  id="contactPhone"
                  placeholder="7x xxx xxxx"
                  inputMode="numeric"
                  value={getLocalPhone(company.contactPhone)}
                  onChange={(e) => {
                    setCompany((prev) => ({ ...prev, contactPhone: toFullPhone(e.target.value) }));
                    clearError('contactPhone');
                  }}
                  className={fieldErrors.contactPhone ? 'input--error' : undefined}
                />
              </div>
              {fieldErrors.contactPhone && <span className="field__error">{fieldErrors.contactPhone}</span>}
            </div>
            <div className="field">
              <label htmlFor="companyBio">{t('Company bio')}</label>
              <textarea
                id="companyBio"
                value={company.bio}
                onChange={(e) => setCompany((prev) => ({ ...prev, bio: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="companySector">{t('Company sector')}</label>
              <select
                id="companySector"
                value={company.sector}
                onChange={(e) => {
                  setCompany((prev) => ({ ...prev, sector: e.target.value }));
                  clearError('sector');
                }}
                className={fieldErrors.sector ? 'input--error' : undefined}
              >
                <option value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</option>
                {companySectors.map((sector) => (
                  <option key={sector} value={sector}>{sector}</option>
                ))}
              </select>
              {fieldErrors.sector && <span className="field__error">{fieldErrors.sector}</span>}
            </div>
            <div className="field">
              <label htmlFor="identifier">{t('identifier')}</label>
              <select
                id="identifier"
                value={account.identifierType}
                onChange={(e) => setAccount((prev) => ({ ...prev, identifierType: e.target.value as IdentifierType }))}
              >
                <option value="EMAIL">{t('Email')}</option>
                <option value="PHONE">{t('Phone')}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="password">{t('password')}</label>
              <PasswordInput
                id="password"
                value={account.password}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, password: e.target.value }));
                  clearError('password');
                }}
                className={fieldErrors.password ? 'input--error' : undefined}
              />
              {fieldErrors.password && <span className="field__error">{fieldErrors.password}</span>}
            </div>
            <div className="field">
              <label htmlFor="confirmPassword">{t('Confirm password')}</label>
              <PasswordInput
                id="confirmPassword"
                value={account.confirmPassword}
                onChange={(e) => {
                  setAccount((prev) => ({ ...prev, confirmPassword: e.target.value }));
                  clearError('confirmPassword');
                }}
                className={fieldErrors.confirmPassword ? 'input--error' : undefined}
              />
              {fieldErrors.confirmPassword && (
                <span className="field__error">{fieldErrors.confirmPassword}</span>
              )}
            </div>
          </>
        )}

        {step === 1 && role === 'INDIVIDUAL' && (
          <>
            <div className="field">
              <label htmlFor="profession">{t('Profession')}</label>
              <input
                id="profession"
                value={individual.profession}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, profession: e.target.value }));
                  clearError('profession');
                }}
                className={fieldErrors.profession ? 'input--error' : undefined}
              />
              {fieldErrors.profession && <span className="field__error">{fieldErrors.profession}</span>}
            </div>
            <div className="field">
              <label htmlFor="preferredCategories">{t('Preferred categories')}</label>
              <input
                id="preferredCategories"
                value={individual.preferredCategories}
                onChange={(e) => {
                  setIndividual((prev) => ({ ...prev, preferredCategories: e.target.value }));
                  clearError('preferredCategories');
                }}
                className={fieldErrors.preferredCategories ? 'input--error' : undefined}
              />
              {fieldErrors.preferredCategories && <span className="field__error">{fieldErrors.preferredCategories}</span>}
            </div>
            <div className="field">
              <label htmlFor="preferredSectors">{t('Preferred sectors')}</label>
              <select
                id="preferredSectors"
                value={individual.preferredSectors}
                onChange={(e) => setIndividual((prev) => ({ ...prev, preferredSectors: e.target.value }))}
              >
                <option value="">{companySectors.length > 0 ? t('Select sector') : t('Loading sectors...')}</option>
                {companySectors.map((sector) => (
                  <option key={sector} value={sector}>{sector}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="skills">{t('Skills')}</label>
              <div className="skill-input">
                <input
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
                  className={fieldErrors.skills ? 'input--error' : undefined}
                />
                <button
                  className="button button--ghost"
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
                </button>
              </div>
              {individual.skills.length > 0 && (
                <div className="skill-list">
                  {individual.skills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                      <button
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
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {fieldErrors.skills && <span className="field__error">{fieldErrors.skills}</span>}
            </div>
          </>
        )}

        {step === steps.length - 1 && (
          <div className="review-panel">
            <div className="review-panel__header">
              <p>{t('Review')}</p>
              <h3>{t('Confirm your details')}</h3>
            </div>
            {role === 'INDIVIDUAL' ? (
              <div className="review-grid">
                <div className="review-row">
                  <span className="review-label">{t('First name')}</span>
                  <span>{individual.firstName}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Last name')}</span>
                  <span>{individual.lastName}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Date of birth')}</span>
                  <span>{individual.dob}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Gender')}</span>
                  <span>{individual.gender}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Email')}</span>
                  <span>{individual.email}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Phone')}</span>
                  <span>{individual.phone}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Address')}</span>
                  <span>{individual.address || '—'}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Driver’s license')}</span>
                  <span>{individual.hasDriversLicense ? t('Yes') : t('No')}</span>
                </div>
                {individual.hasDriversLicense && (
                  <div className="review-row">
                    <span className="review-label">{t('License type')}</span>
                    <span>{individual.driversLicenseType || '—'}</span>
                  </div>
                )}
                <div className="review-row">
                  <span className="review-label">{t('Profession')}</span>
                  <span>{individual.profession}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Preferred categories')}</span>
                  <span>{individual.preferredCategories}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Preferred sectors')}</span>
                  <span>{individual.preferredSectors || '—'}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Skills')}</span>
                  <span>{individual.skills.length > 0 ? individual.skills.join(', ') : '—'}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Identifier')}</span>
                  <span>{account.identifierType}</span>
                </div>
              </div>
            ) : (
              <div className="review-grid">
                <div className="review-row">
                  <span className="review-label">{t('Company name')}</span>
                  <span>{company.companyName}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Address')}</span>
                  <span>{company.address}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Contact person')}</span>
                  <span>{company.contactPerson}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Contact email')}</span>
                  <span>{company.contactEmail}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Contact phone')}</span>
                  <span>{company.contactPhone}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Company bio')}</span>
                  <span>{company.bio || '—'}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Sector')}</span>
                  <span>{company.sector}</span>
                </div>
                <div className="review-row">
                  <span className="review-label">{t('Identifier')}</span>
                  <span>{account.identifierType}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={`stepper__actions ${step === steps.length - 1 ? 'stepper__actions--review' : ''}`}>
          {step < steps.length - 1 ? (
            <>
              {step > 0 && (
                <button className="button button--ghost" type="button" onClick={previousStep}>
                  {t('Back')}
                </button>
              )}
              <button className="button" type="button" onClick={nextStep}>
                {t('Next')}
              </button>
            </>
          ) : (
            <>
              <div className="review-confirm">
                <label className="confirm-row">
                  <input
                    type="checkbox"
                    checked={isConfirmed}
                    onChange={(e) => {
                      setIsConfirmed(e.target.checked);
                      clearError('confirm');
                    }}
                  />{' '}
                  I confirm the details are correct.
                </label>
                {fieldErrors.confirm && <span className="field__error">{fieldErrors.confirm}</span>}
              </div>
              <div className="stepper__buttons">
                <button className="button button--ghost" type="button" onClick={previousStep}>
                  {t('Back')}
                </button>
                <button className="button" type="submit" disabled={isSubmitting || !isConfirmed}>
                  {t('Confirm registration')}
                </button>
              </div>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
