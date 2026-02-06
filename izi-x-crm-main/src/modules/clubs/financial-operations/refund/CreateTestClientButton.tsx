import React, { type FC, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Button, useSnackbar } from '@/src/components';
import { getErrorMessage } from '@/src/core/errors';
import { useApolloClient } from '@apollo/client/react';
import { useRegisterClubPlayer } from '@/src/components/forms/client-register/hooks/useRegisterClubPlayer';
import { useTestPlayerId } from './useTestPlayerId';

// Валидный E.164 для US (area code 202, 555 exchange)
const TEST_CLIENT_PHONE_E164 = '+12025551234';
const TEST_CLIENT_NAME = 'Тестовый клиент';

export interface CreateTestClientButtonProps {
  clubId: string;
}

/**
 * Кнопка создания тестового клиента +1 (111) 111-11-11.
 * Только в dev-режиме. Скрыта, если клиент уже есть.
 * Телефон +1 (202) 555-12-34 — валидный E.164.
 */
export const CreateTestClientButton: FC<CreateTestClientButtonProps> = ({
  clubId,
}): ReactNode => {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const apolloClient = useApolloClient();
  const testPlayerId = useTestPlayerId(clubId);
  const { registerPlayer, loading } = useRegisterClubPlayer({ clubId });

  if (!import.meta.env.DEV || !clubId) return null;
  if (testPlayerId) return null;

  const handleCreate = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const result = await registerPlayer({
        phone: TEST_CLIENT_PHONE_E164,
        name: TEST_CLIENT_NAME,
      });
      if (result) {
        await apolloClient.refetchQueries({ include: 'active' });
        snackbar.success('Тестовый клиент создан');
      } else {
        snackbar.error('Не удалось создать клиента');
      }
    } catch (err) {
      snackbar.error(getErrorMessage(intl, err));
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={(e) => void handleCreate(e)}
      disabled={loading}
    >
      {loading ? 'Создание...' : 'Создать тестового клиента +1 (202) 555-12-34'}
    </Button>
  );
};
