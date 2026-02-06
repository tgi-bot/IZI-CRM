import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Spin } from 'antd';
import type { MessageKey } from '@/src/generated/messages';

interface EntityLoadingProps {
  message?: string;
}

export const EntityLoading: FC<EntityLoadingProps> = ({ message }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const defaultMessage = message || t('common.entityUi.loading');

  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-2">
        <Spin size="default" />
        <p className="text-sm text-muted-foreground">{defaultMessage}</p>
      </div>
    </div>
  );
};
