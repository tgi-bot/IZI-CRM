import React, { createContext, useContext, type ReactNode } from 'react';
import type { FC } from 'react';
import { useEffect } from 'react';
import { logger } from '../logger';
import { useStorageState } from '@/src/core';
import type { Theme } from './types';
import { useSystemTheme } from './useSystemTheme';

export const useThemeState = () => {
  // NOTE: store only explicit user choice in localStorage.
  // If value is null => follow system settings (prefers-color-scheme).
  const [storedTheme, setStoredTheme] = useStorageState<Theme>('theme');
  const systemTheme = useSystemTheme();

  const appliedTheme: Theme = storedTheme ?? systemTheme;

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    if (appliedTheme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }

    logger.debug(
      `Theme changed to: ${appliedTheme} (pref: ${storedTheme ?? 'system'})`,
      'useTheme'
    );
  }, [appliedTheme, storedTheme]);

  const toggleTheme = () => {
    const currentTheme: Theme = appliedTheme;

    setStoredTheme(currentTheme === 'light' ? 'dark' : 'light');
  };

  return {
    theme: storedTheme, // null => system
    appliedTheme,
    isLightTheme: appliedTheme === 'light',
    isDarkTheme: appliedTheme === 'dark',
    toggleTheme,
    setTheme: setStoredTheme, // accepts Theme | null
  };
};

const ThemeContext = createContext<ReturnType<typeof useThemeState> | undefined>(undefined);

export const ThemeProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const theme = useThemeState();

  return <ThemeContext.Provider value={{ ...theme }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }

  return context;
};
