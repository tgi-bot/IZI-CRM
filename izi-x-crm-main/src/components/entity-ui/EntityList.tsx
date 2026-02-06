import React from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { EntitySection } from './EntitySection';
import { EntityListItem } from './EntityListItem';
import type { MessageKey } from '@/src/generated/messages';

interface EntityListProps {
  title: string;
  items: Array<{
    id: string;
    primaryText: ReactNode;
    secondaryText?: ReactNode;
    rightContent?: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    className?: string;
  }>;
  emptyMessage?: string;
  className?: string;
  showCount?: boolean; // Show count in title, default true
}

/**
 * Компонент для отображения списков связанных сущностей
 * Обеспечивает единый spacing и обработку пустых состояний
 */
export const EntityList: FC<EntityListProps> = ({
  title,
  items,
  emptyMessage,
  className,
  showCount = true,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const defaultEmptyMessage = t('common.entityUi.list.empty');

  if (items.length === 0) {
    return (
      <EntitySection title={title}>
        <div className="text-sm text-muted-foreground">{emptyMessage || defaultEmptyMessage}</div>
      </EntitySection>
    );
  }

  const displayTitle = showCount ? `${title} (${items.length})` : title;

  return (
    <EntitySection title={displayTitle} className={className}>
      <div className="space-y-2">
        {items.map((item) => (
          <EntityListItem
            key={item.id}
            primaryText={item.primaryText}
            secondaryText={item.secondaryText}
            rightContent={item.rightContent}
            onClick={item.onClick}
            disabled={item.disabled}
            className={item.className}
          />
        ))}
      </div>
    </EntitySection>
  );
};
