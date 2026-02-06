import React, { createContext, useContext, useEffect, useMemo, ReactNode } from 'react';
import { IntlProvider } from 'react-intl';
import type { Locale, Direction } from './types';
import { SUPPORTED_LANGUAGES } from './types';
import { messages } from '../../generated/messages';
import { useStorage, useStorageState } from '@/src/core/storage';
import { includes } from 'lodash';

const LANGUAGE_STORAGE_KEY = 'language';

function getDefaultLanguage(): Locale {
  const envLang = import.meta.env.VITE_DEFAULT_LANGUAGE as Locale | undefined;

  if (envLang && SUPPORTED_LANGUAGES.includes(envLang)) {
    return envLang;
  }

  return 'en';
}

const DEFAULT_LANGUAGE: Locale = getDefaultLanguage();

function getDirection(locale: Locale): Direction {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export interface LocaleContextType {
  locale: Locale;
  direction: Direction;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export const LocaleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const storage = useStorage();
  const [locale, setLocale] = useStorageState<Locale>(
    LANGUAGE_STORAGE_KEY,
    [storage.get(LANGUAGE_STORAGE_KEY, null), DEFAULT_LANGUAGE].filter((locale) =>
      includes(SUPPORTED_LANGUAGES, locale)
    )
  );

  const direction = useMemo(() => getDirection(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
  }, [locale, direction]);

  const value = useMemo<LocaleContextType>(
    () => ({
      locale,
      direction,
      setLocale: setLocale,
    }),
    [locale, direction, setLocale]
  );

  const intlMessages = useMemo(() => {
    return messages[locale] || messages[DEFAULT_LANGUAGE];
  }, [locale]);

  return (
    <LocaleContext.Provider value={value}>
      <IntlProvider locale={locale} messages={intlMessages} defaultLocale={DEFAULT_LANGUAGE}>
        {children}
      </IntlProvider>
    </LocaleContext.Provider>
  );
};

export const useLocale = () => {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error('useLocale must be used within LocaleProvider');
  }

  return context;
};
