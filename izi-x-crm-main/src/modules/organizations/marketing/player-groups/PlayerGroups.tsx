import React from 'react';
import type { FC } from 'react';
import { Info, Users } from 'lucide-react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { Tooltip } from 'antd';
import { EmptyState } from '@/src/components';

/**
 * PlayerGroups module
 * Displays and manages player groups for organizations.
 */
export const PlayerGroups: FC = () => {
  const actions = (
    <Tooltip title="Такой же раздел как в клубах, только в колонку кол-во игроков пишется сумма по всем клубам">
      <button
        type="button"
        className="flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        aria-label="Информация о разделе"
      >
        <Info className="h-4 w-4" />
      </button>
    </Tooltip>
  );

  return (
    <PageContent actions={actions}>
      <EmptyState icon={Users} title="Группы игроков" description="Раздел находится в разработке" />
    </PageContent>
  );
};
