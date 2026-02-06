import React, { ReactNode } from 'react';
import type { FC } from 'react';
import { Outlet } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme, useLocale } from '@/src/core';
import { useIntl } from 'react-intl';
import { LanguageSwitcher, Button } from '@/src/components';
import { cn } from '@/src/components';
import logoFull from '@/src/assets/icons/logo-full.svg';

interface PublicLayoutViewProps {
  /** Content to render inside the layout */
  children?: ReactNode;
}
/**
 * PublicLayoutView component
 * Layout for public pages (authentication, confirmations, etc.)
 * Features:
 * - Decorative animated background elements
 * - Top navigation with brand logo and controls (language, theme)
 * - Centered main content card with backdrop blur
 * - Footer with pulsing animation and localized text
 * - Theme-aware, RTL-ready, responsive
 */
export const PublicLayoutView: FC<PublicLayoutViewProps> = ({ children }) => {
  const { isLightTheme, isDarkTheme, toggleTheme } = useTheme();
  const { direction } = useLocale();
  const intl = useIntl();
  const currentYear = new Date().getFullYear();

  return (
    <div
      className={cn(
        'min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-500',
        isLightTheme ? 'bg-gray-50' : 'bg-dark-bg'
      )}
      dir={direction}
    >
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand/20 rounded-full blur-[120px] animate-pulse" />
      <div
        className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand/10 rounded-full blur-[120px] animate-pulse"
        style={{ animationDelay: '700ms' }}
      />
      {/* Top Navigation */}
      <div className={cn('fixed top-0 left-0 right-0 p-6 flex justify-between items-center z-50')}>
        <img src={logoFull} alt="IZI X" className="h-6" />
        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            aria-label={isDarkTheme ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
            title={isDarkTheme ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
          >
            {isDarkTheme ? <Sun size={20} /> : <Moon size={20} />}
          </Button>
        </div>
      </div>
      {/* Main Content */}
      <div className="w-full max-w-md z-10">
        <div
          className={cn(
            'bg-white/70 dark:bg-dark-card/70 backdrop-blur-xl border p-8 rounded-[32px] shadow-2xl',
            isLightTheme ? 'border-white/20' : 'border-dark-border'
          )}
        >
          {children || <Outlet />}
        </div>
        {/* Footer */}
        <footer
          className={cn(
            'mt-8 text-xs font-medium uppercase tracking-widest text-center animate-pulse',
            isLightTheme ? 'text-gray-400' : 'text-dark-muted'
          )}
        >
          {intl.formatMessage({ id: 'layout.publicFooter' }, { year: currentYear })}
        </footer>
      </div>
    </div>
  );
};
