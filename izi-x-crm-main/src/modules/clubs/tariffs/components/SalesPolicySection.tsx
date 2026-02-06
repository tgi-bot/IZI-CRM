import React from 'react';
import type { FC } from 'react';
import { Plus, X } from 'lucide-react';
import type { ScheduleFieldsFragment } from '@graphql/generated/graphql';
import type { TariffSalesPolicyForm } from '../hooks/useTariffModal';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button as UIButton,
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldGroup,
  Field,
  FieldLabel,
  Select,
} from '@/src/components';
import { getEnumOptions } from '@/src/components';
import { PurchaseChannel } from '@graphql/generated/graphql';

interface SalesPolicySectionProps {
  salesPolicies: TariffSalesPolicyForm[];
  onChange: (policies: TariffSalesPolicyForm[]) => void;
  schedules: ScheduleFieldsFragment[];
  readOnly?: boolean;
}

export const SalesPolicySection: FC<SalesPolicySectionProps> = ({
  salesPolicies,
  onChange,
  schedules,
  readOnly,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const activeSchedules = schedules.filter((s) => !s.deletedAt);

  const getAvailableSchedules = (currentIndex: number) => {
    const selectedScheduleIds = salesPolicies
      .map((p, idx) => (idx !== currentIndex ? p.scheduleId : null))
      .filter((id): id is string => id !== null && id !== undefined);

    return activeSchedules.filter(
      (schedule) =>
        !selectedScheduleIds.includes(schedule.id) ||
        schedule.id === salesPolicies[currentIndex]?.scheduleId
    );
  };

  const addSalesPolicy = () => {
    const selectedScheduleIds = salesPolicies
      .map((p) => p.scheduleId)
      .filter((id): id is string => id !== null && id !== undefined);

    const availableSchedules = activeSchedules.filter((s) => !selectedScheduleIds.includes(s.id));

    const alwaysSchedule = availableSchedules.find((s) => s.isSystem);
    const schedule = alwaysSchedule || availableSchedules[0];

    if (!schedule) return;

    const newPolicy: TariffSalesPolicyForm = {
      scheduleId: schedule.id,
      purchaseChannels: [],
    };

    onChange([...salesPolicies, newPolicy]);
  };

  const updateSalesPolicy = (index: number, updates: Partial<TariffSalesPolicyForm>) => {
    const updated = [...salesPolicies];

    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  const removeSalesPolicy = (index: number) => {
    onChange(salesPolicies.filter((_, i) => i !== index));
  };

  const channelOptions = getEnumOptions(intl, PurchaseChannel).map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

  const hasAvailableSchedules = () => {
    const selectedScheduleIds = salesPolicies
      .map((p) => p.scheduleId)
      .filter((id): id is string => id !== null && id !== undefined);

    return activeSchedules.some((s) => !selectedScheduleIds.includes(s.id));
  };

  return (
    <FieldSet>
      <FieldLegend>{t('tariffs.components.salesPolicy.title')}</FieldLegend>
      <FieldDescription>{t('tariffs.components.salesPolicy.description')}</FieldDescription>
      <FieldGroup>
        {salesPolicies.map((policy, idx) => {
          const availableSchedules = getAvailableSchedules(idx);

          return (
            <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/30 border-border">
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel>{t('tariffs.components.salesPolicy.scheduleLabel')}</FieldLabel>
                  <Select
                    value={policy.scheduleId}
                    onChange={(value) => updateSalesPolicy(idx, { scheduleId: value })}
                    options={availableSchedules.map((s) => ({ value: s.id, label: s.name }))}
                    style={{ width: '100%' }}
                    disabled={readOnly}
                  />
                </Field>
                <Field>
                  <FieldLabel>{t('tariffs.components.salesPolicy.channelsLabel')}</FieldLabel>
                  <Select
                    mode="multiple"
                    value={policy.purchaseChannels.length > 0 ? policy.purchaseChannels : undefined}
                    onChange={(value) =>
                      updateSalesPolicy(idx, { purchaseChannels: value.length > 0 ? value : [] })
                    }
                    options={channelOptions}
                    style={{ width: '100%' }}
                    placeholder={t('tariffs.components.salesPolicy.allChannelsPlaceholder')}
                    allowClear
                    disabled={readOnly}
                  />
                </Field>
              </div>
              {!readOnly && (
                <UIButton
                  type="button"
                  variant="outline"
                  onClick={() => removeSalesPolicy(idx)}
                  className="w-full border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:border-destructive/50"
                >
                  <X size={14} className="mr-2" />
                  {t('actions.remove')}
                </UIButton>
              )}
            </div>
          );
        })}
        {!readOnly && hasAvailableSchedules() && (
          <UIButton type="button" variant="outline" onClick={addSalesPolicy} className="w-full">
            <Plus size={14} className="mr-2" />
            {t('tariffs.components.salesPolicy.addPolicy')}
          </UIButton>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
