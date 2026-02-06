import React, { useCallback, useMemo } from 'react';
import type { FC } from 'react';
import { User as UserIcon, LogOut, Headphones } from 'lucide-react';
import { Button } from '@/src/components';
import { Dropdown } from 'antd';
import { useIntl } from 'react-intl';
import { useLocale } from '@/src/core';
import type { User } from '@graphql/generated/graphql';

export interface UserViewProps {
  user: User;
  displayName: string;
  onProfileClick: () => void;
  onLogout: () => void | Promise<void>;
}
export const UserView: FC<UserViewProps> = ({ user, displayName, onProfileClick, onLogout }) => {
  const intl = useIntl();
  const { locale } = useLocale();

  const supportBotUrl = useMemo(() => {
    if (locale === 'ru') {
      return import.meta.env.VITE_SUPPORT_BOT_URL_RU || 'https://t.me/AdmIZISupportRU_bot';
    }

    return import.meta.env.VITE_SUPPORT_BOT_URL_EN || 'https://t.me/AdmIZISupportEN_bot';
  }, [locale]);

  const handleSupportClick = useCallback(() => {
    window.open(supportBotUrl, '_blank', 'noopener,noreferrer');
  }, [supportBotUrl]);

  const menuItems = [
    {
      type: 'group' as const,
      label: (
        <div className="flex flex-col space-y-1">
          <p className="text-sm font-semibold">{displayName}</p>
          {user.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
        </div>
      ),
      children: [
        {
          key: 'profile',
          label: (
            <div className="flex items-center">
              <UserIcon size={16} className="mr-2" />
              <span>{intl.formatMessage({ id: 'userMenu.profile' })}</span>
            </div>
          ),
          onClick: onProfileClick,
        },
        {
          key: 'support',
          label: (
            <div className="flex items-center">
              <Headphones size={16} className="mr-2" />
              <span>{intl.formatMessage({ id: 'userMenu.support' })}</span>
            </div>
          ),
          onClick: handleSupportClick,
        },
        {
          type: 'divider' as const,
        },
        {
          key: 'logout',
          danger: true,
          label: (
            <div className="flex items-center">
              <LogOut size={16} className="mr-2" />
              <span>{intl.formatMessage({ id: 'userMenu.logout' })}</span>
            </div>
          ),
          onClick: onLogout,
        },
      ],
    },
  ];

  return (
    <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
      <Button
        size="icon"
        variant="ghost"
        aria-label={intl.formatMessage({ id: 'userMenu.ariaLabel' })}
        className="p-0 h-auto w-auto"
      >
        <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:opacity-80 transition-opacity bg-secondary text-secondary-foreground">
          <UserIcon size={16} />
        </div>
      </Button>
    </Dropdown>
  );
};
