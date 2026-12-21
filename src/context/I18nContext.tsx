import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations, type Language } from './translations';

const LANGUAGE_KEY = 'language';
const DATE_LOCALES: Record<Language, string> = { en: 'en-LK', si: 'si-LK', ta: 'ta-LK' };
// Chrome ships no Sinhala month names (falls back to "Dec"), so Sinhala dates are built here.
const SI_MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];


interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** Formats an ISO date/datetime in the selected language; unparseable values are returned as-is. */
  formatDate: (value: string | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    return stored === 'si' || stored === 'ta' ? stored : 'en';
  });

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(() => ({
    language,
    setLanguage,
    t: (key, vars) => {
      const entry = translations[key];
      const text = entry?.[language] ?? entry?.en ?? key;
      return vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : text;
    },
    formatDate: (value) => {
      if (!value) {
        return '';
      }
      // A bare yyyy-mm-dd is parsed as local midnight so the day doesn't shift by time zone.
      const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
      if (Number.isNaN(parsed.getTime())) {
        return value;
      }
      if (language === 'si') {
        return `${parsed.getFullYear()} ${SI_MONTHS[parsed.getMonth()]} ${parsed.getDate()}`;
      }
      return parsed.toLocaleDateString(DATE_LOCALES[language], { year: 'numeric', month: 'short', day: 'numeric' });
    }
  }), [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}
