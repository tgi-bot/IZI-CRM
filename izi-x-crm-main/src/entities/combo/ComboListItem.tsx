import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { Package } from 'lucide-react';
import type { ComboListItemFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

interface ComboListItemProps {
  combo: ComboListItemFragment;
  title?: string;
}

export const ComboListItem: FC<ComboListItemProps> = ({ combo, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.COMBO,
  });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const handleClick = () => {
    openEntity({ id: combo.id });
  };

  return (
    <EntityListItem
      title={title}
      icon={title ? Package : undefined}
      primaryText={combo.name}
      rightContent={<div className="font-semibold text-sm">{formatAmount(combo.price)}</div>}
      onClick={handleClick}
    />
  );
};

ComboListItem.displayName = 'ComboListItem';
