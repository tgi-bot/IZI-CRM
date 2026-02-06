import React, { useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { useAuth, useCurrentUserProfile } from '@/src/core';
import { UserView } from './views/UserView';
import { UserModal } from './UserModal';

export const UserProfile: FC = () => {
  const intl = useIntl();
  const user = useCurrentUserProfile();
  const { logout } = useAuth();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const displayName = user.name || intl.formatMessage({ id: 'userMenu.defaultUserName' });

  return (
    <>
      <UserView
        user={user}
        displayName={displayName}
        onProfileClick={() => setIsProfileModalOpen(true)}
        onLogout={logout}
      />
      <UserModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
    </>
  );
};
