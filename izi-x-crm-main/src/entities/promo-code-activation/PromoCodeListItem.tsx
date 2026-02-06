import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { Tag } from 'antd';
import { Gift } from 'lucide-react';
import type { PromoCodeActivation } from './types';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDateTime } from '@/src/components';

interface PromoCodeListItemProps {
  activation: PromoCodeActivation;
  title?: string;
}

export const PromoCodeListItem: FC<PromoCodeListItemProps> = ({ activation, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PROMO_CODE_ACTIVATION,
  });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const handleClick = () => {
    openEntity({ id: activation.id });
  };

  const primaryText = (
    <div className="flex items-center gap-2">
      <span className="font-mono font-semibold">{activation.promoCode}</span>
    </div>
  );

  return (
    <EntityListItem
      title={title}
      icon={title ? Gift : undefined}
      primaryText={title ? primaryText : activation.promoCode}
      secondaryText={<FormattedDateTime value={activation.activatedAt} />}
      rightContent={
        <div className="flex items-center gap-2">
          <Tag
            variant="outlined"
            className="text-[10px] bg-green-500/10 text-green-600 border-green-500/20"
          >
            Активирован
          </Tag>
          <div className="font-semibold text-sm text-green-600">
            +{formatAmount(activation.bonusAmount)}
          </div>
        </div>
      }
      onClick={handleClick}
    />
  );
};
