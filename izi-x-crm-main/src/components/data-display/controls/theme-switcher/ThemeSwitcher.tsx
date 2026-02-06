import React from 'react';
import type { FC } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { Dropdown, Tooltip } from 'antd';
import { useIntl } from 'react-intl';
import { Button } from '@/src/components';
import { useTheme } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';

export const ThemeSwitcher: FC = () => {
  const { theme, isDarkTheme, setTheme } = useTheme();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const currentThemeKey: MessageKey =
    theme === null
      ? 'themeSwitcher.button.aria.system'
      : isDarkTheme
        ? 'themeSwitcher.button.aria.dark'
        : 'themeSwitcher.button.aria.light';

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        selectable: true,
        selectedKeys: [theme ?? 'system'],
        items: [
          { key: 'light', label: t('themeSwitcher.menu.light') },
          { key: 'dark', label: t('themeSwitcher.menu.dark') },
          {
            key: 'system',
            label: (
              <Tooltip title={t('themeSwitcher.menu.systemTooltip')}>
                <span>{t('themeSwitcher.menu.system')}</span>
              </Tooltip>
            ),
          },
        ],
        onClick: ({ key }) => {
          setTheme(key === 'system' ? null : (key as 'light' | 'dark'));
        },
      }}
    >
      <Button
        size="icon"
        variant="ghost"
        aria-label={t(currentThemeKey)}
        title={t(currentThemeKey)}
      >
        {theme === null ? (
          <Monitor size={20} />
        ) : isDarkTheme ? (
          <Moon size={20} />
        ) : (
          <Sun size={20} />
        )}
      </Button>
    </Dropdown>
  );
};
