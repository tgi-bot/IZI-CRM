import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import type { Amount } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

interface EntitySummaryProps {
  total: Amount | number;
  paid?: Amount | number;
  remaining?: Amount | number;
  additionalInfo?: string;
}

export const EntitySummary: FC<EntitySummaryProps> = ({
  total,
  paid,
  remaining,
  additionalInfo,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  return (
    <div className="bg-muted/50 p-4 rounded-lg">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium">{t('common.entityUi.summary.total')}:</span>
        <span className="text-lg font-bold">{formatAmount(total)}</span>
      </div>
      {paid !== undefined && (
        <div className="flex justify-between items-center mt-2">
          <span className="text-sm text-muted-foreground">
            {t('common.entityUi.summary.paid')}:
          </span>
          <span className="text-sm font-semibold text-emerald-600">{formatAmount(paid)}</span>
        </div>
      )}
      {remaining !== undefined && (
        <div className="flex justify-between items-center mt-2">
          <span className="text-sm text-muted-foreground">
            {t('common.entityUi.summary.remaining')}:
          </span>
          <span className="text-sm font-semibold text-amber-600">{formatAmount(remaining)}</span>
        </div>
      )}
      {additionalInfo && (
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-muted-foreground">{additionalInfo}</span>
        </div>
      )}
    </div>
  );
};
