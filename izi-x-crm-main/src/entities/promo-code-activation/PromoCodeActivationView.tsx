import React from 'react';
import type { FC } from 'react';
import { EntityField, EntityMetadata } from '@/src/components';
import type { PromoCodeActivation } from './types';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDateTime } from '@/src/components';

interface PromoCodeActivationViewProps {
  activation: PromoCodeActivation;
}

export const PromoCodeActivationView: FC<PromoCodeActivationViewProps> = ({ activation }) => {
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <EntityField
          label="Промокод"
          value={<span className="font-mono font-semibold">{activation.promoCode}</span>}
        />
        <EntityField label="Бонус" value={formatAmount(activation.bonusAmount)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <EntityField label="Клиент" value={activation.clientName} />
        <EntityField label="ID клиента" value={activation.clientId} />
      </div>

      {/* Дополнительная информация */}
      <EntityMetadata
        items={[
          { label: 'ID активации:', value: activation.id },
          { label: 'Дата активации:', value: <FormattedDateTime value={activation.activatedAt} /> },
          { label: 'ID промокода:', value: activation.promoCodeId },
        ]}
      />
    </div>
  );
};
