import React from 'react';
import type { FC } from 'react';
import { Tooltip } from 'antd';
import { useIntl } from 'react-intl';
import type { EarlyEndTimeBehavior, RefundMode } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import {
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldGroup,
  Field,
  FieldLabel,
  Select,
} from '@/src/components';

interface RefundPolicySectionProps {
  earlyEndTimeBehavior: EarlyEndTimeBehavior;
  refundMode: RefundMode | null;
  onChange: (next: {
    earlyEndTimeBehavior: EarlyEndTimeBehavior;
    refundMode: RefundMode | null;
  }) => void;
  readOnly?: boolean;
}

const NO_REFUND_VALUE = '__none__' as const;

export const RefundPolicySection: FC<RefundPolicySectionProps> = ({
  earlyEndTimeBehavior,
  refundMode,
  onChange,
  readOnly,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <FieldSet>
      <FieldLegend>{t('tariffs.refundPolicy.title')}</FieldLegend>
      <FieldDescription>{t('tariffs.refundPolicy.description')}</FieldDescription>
      <FieldGroup>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel>
              <Tooltip title={t('tariffs.refundPolicy.earlyEnd.tooltip')}>
                <span className="cursor-help underline decoration-dotted">
                  {t('tariffs.refundPolicy.earlyEnd.label')}
                </span>
              </Tooltip>
            </FieldLabel>
            <Select
              value={earlyEndTimeBehavior}
              onChange={(value) =>
                onChange({
                  earlyEndTimeBehavior: value as EarlyEndTimeBehavior,
                  refundMode,
                })
              }
              options={[
                { value: 'KEEP', label: t('tariffs.refundPolicy.earlyEnd.keep') },
                { value: 'BURN', label: t('tariffs.refundPolicy.earlyEnd.burn') },
              ]}
              style={{ width: '100%' }}
              disabled={readOnly}
            />
          </Field>

          <Field>
            <FieldLabel>
              <Tooltip title={t('tariffs.refundPolicy.refund.tooltip')}>
                <span className="cursor-help underline decoration-dotted">
                  {t('tariffs.refundPolicy.refund.label')}
                </span>
              </Tooltip>
            </FieldLabel>
            <Select
              value={(refundMode ?? NO_REFUND_VALUE) as string}
              onChange={(value) =>
                onChange({
                  earlyEndTimeBehavior,
                  refundMode: value === NO_REFUND_VALUE ? null : (value as RefundMode),
                })
              }
              options={[
                { value: NO_REFUND_VALUE, label: t('tariffs.refundPolicy.refund.disabled') },
                {
                  value: 'MANUAL_END_PRO_RATA_REMAINING_VALUE_TO_BONUS',
                  label: t('tariffs.refundPolicy.refund.manualEndProRataRemainingValueToBonus'),
                },
              ]}
              style={{ width: '100%' }}
              disabled={readOnly}
            />
          </Field>
        </div>
      </FieldGroup>
    </FieldSet>
  );
};
