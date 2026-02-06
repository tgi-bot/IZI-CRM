import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Tooltip } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
import { cn } from '@/src/components';

export type ViewType = 'clubs' | 'organizations';

/**
 * View label key mapping
 * Maps view types to i18n message keys
 */
const VIEW_LABEL_KEYS: Record<ViewType, MessageKey> = {
  organizations: 'common.viewSwitcher.organizations',
  clubs: 'common.viewSwitcher.clubs',
};

/**
 * ViewSwitcher component props
 */
export interface ViewSwitcherProps {
  /** Current active view */
  value: ViewType;
  /** Callback when view changes */
  onChange: (value: ViewType) => void;
  /** Optional className for custom styling */
  className?: string;
  /** Disabled views */
  disabled?: ViewType[];
  /** Callback when disabled view is clicked */
  onDisabledClick?: (view: ViewType) => void;
  /** Tooltip text for disabled views */
  disabledTooltips?: Partial<Record<ViewType, string>>;
}
/**
 * ViewSwitcher component
 * Reusable view switcher for switching between clubs and organizations views
 * Uses the same UI/UX pattern as LanguageSwitcher
 * RTL-ready, theme-aware
 */
export function ViewSwitcher({
  value,
  onChange,
  className,
  disabled = [],
  onDisabledClick,
  disabledTooltips,
}: ViewSwitcherProps): ReactNode {
  const intl = useIntl();

  const handleViewChange = (view: ViewType): void => {
    if (disabled.includes(view)) {
      onDisabledClick?.(view);

      return;
    }

    onChange(view);
  };

  return (
    <div
      className={cn(
        'inline-flex w-fit bg-gray-100 dark:bg-white/5 p-1 rounded-2xl border border-gray-200 dark:border-dark-border',
        className
      )}
    >
      {(['organizations', 'clubs'] as ViewType[]).map((view) => {
        const isDisabled = disabled.includes(view);

        const button = (
          <button
            key={view}
            onClick={() => handleViewChange(view)}
            type="button"
            className={cn(
              'px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200',
              value === view
                ? 'bg-white dark:bg-brand text-black shadow-sm'
                : 'text-gray-500 dark:text-dark-muted hover:text-gray-800 dark:hover:text-white',
              isDisabled && 'opacity-50 cursor-not-allowed'
            )}
            aria-disabled={isDisabled}
          >
            {intl.formatMessage({ id: VIEW_LABEL_KEYS[view] })}
          </button>
        );

        const tooltipText = disabledTooltips?.[view];

        if (isDisabled && tooltipText) {
          return (
            <Tooltip key={view} title={tooltipText}>
              <span className="inline-flex">{button}</span>
            </Tooltip>
          );
        }

        return button;
      })}
    </div>
  );
}
