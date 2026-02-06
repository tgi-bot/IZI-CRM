import React from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { EntitySection } from './EntitySection';
import type { MessageKey } from '@/src/generated/messages';

interface EntityMetadataItem {
  label: string;
  value: ReactNode;
}

interface EntityMetadataProps {
  title?: string;
  items: EntityMetadataItem[];
}

export const EntityMetadata: FC<EntityMetadataProps> = ({ title, items }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const defaultTitle = title || t('common.entityUi.metadata.title');

  return (
    <EntitySection title={defaultTitle}>
      <div className="space-y-2 text-xs">
        {items.map((item, index) => (
          <div key={index} className="flex justify-between">
            <span className="text-muted-foreground">{item.label}</span>
            <span className="font-mono font-medium">{item.value}</span>
          </div>
        ))}
      </div>
    </EntitySection>
  );
};
