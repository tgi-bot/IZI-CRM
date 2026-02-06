import * as React from 'react';
import type { ReactNode } from 'react';
import { useLocale } from '@/src/core';
import { SUPPORTED_LANGUAGES } from '@/src/core';
import type { Locale } from '@/src/core';
import { cn } from '@/src/components';

/**
 * Language label mapping
 * Maps language codes to display labels
 */
const LANGUAGE_LABELS: Record<Locale, string> = {
  en: 'EN',
  ru: 'RU',
  ar: 'AR',
};

/**
 * LanguageSwitcher component props
 */
export interface LanguageSwitcherProps {
  /** Optional className for custom styling */
  className?: string;
}
/**
 * LanguageSwitcher component
 * Reusable language switcher for switching between supported languages
 * Uses LocaleContext for locale management
 * RTL-ready, theme-aware
 */
export function LanguageSwitcher({ className }: LanguageSwitcherProps): ReactNode {
  const { locale, setLocale } = useLocale();

  const handleLanguageChange = (lang: Locale): void => {
    setLocale(lang);
  };

  return (
    <div
      className={cn(
        'inline-flex w-fit bg-gray-100 dark:bg-white/5 p-1 rounded-2xl border border-gray-200 dark:border-dark-border',
        className
      )}
    >
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang}
          onClick={() => handleLanguageChange(lang)}
          type="button"
          className={cn(
            'px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200',
            locale === lang
              ? 'bg-white dark:bg-brand text-black shadow-sm'
              : 'text-gray-500 dark:text-dark-muted hover:text-gray-800 dark:hover:text-white'
          )}
        >
          {LANGUAGE_LABELS[lang]}
        </button>
      ))}
    </div>
  );
}
