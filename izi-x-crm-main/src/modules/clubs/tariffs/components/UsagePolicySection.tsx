import React from 'react';
import type { FC } from 'react';
import { Plus, X } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { ScheduleFieldsFragment, ZoneFieldsFragment } from '@graphql/generated/graphql';
import type { TariffUsagePolicyForm } from '../hooks/useTariffModal';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button as UIButton,
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldGroup,
  Field,
  FieldLabel,
  NumberInput,
  Select,
} from '@/src/components';

interface UsagePolicySectionProps {
  usagePolicies: TariffUsagePolicyForm[];
  onChange: (policies: TariffUsagePolicyForm[]) => void;
  schedules: ScheduleFieldsFragment[];
  zones: ZoneFieldsFragment[];
  readOnly?: boolean;
}

export const UsagePolicySection: FC<UsagePolicySectionProps> = ({
  usagePolicies,
  onChange,
  schedules,
  zones,
  readOnly,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const activeSchedules = schedules.filter((s) => !s.deletedAt);

  const addUsagePolicy = () => {
    // Get available schedules (exclude already selected start schedules)
    const selectedStartScheduleIds = usagePolicies
      .map((p) => p.startScheduleId)
      .filter((id): id is string => id !== null);
    const availableSchedules = activeSchedules.filter(
      (s) => !selectedStartScheduleIds.includes(s.id)
    );

    const firstAvailableSchedule = availableSchedules[0];

    if (!firstAvailableSchedule) return;

    const newPolicy: TariffUsagePolicyForm = {
      startScheduleId: firstAvailableSchedule.id,
      extraFinishScheduleId: null,
      pricesByZone: {},
    };

    onChange([...usagePolicies, newPolicy]);
  };

  const updateUsagePolicy = (index: number, updates: Partial<TariffUsagePolicyForm>) => {
    const updated = [...usagePolicies];

    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  const removeUsagePolicy = (index: number) => {
    onChange(usagePolicies.filter((_, i) => i !== index));
  };

  const getAvailableStartSchedules = (currentIndex: number) => {
    const selectedStartScheduleIds = usagePolicies
      .map((p, idx) => (idx !== currentIndex ? p.startScheduleId : null))
      .filter((id): id is string => id !== null);

    return activeSchedules.filter((s) => !selectedStartScheduleIds.includes(s.id));
  };

  // Check if there are available schedules for new policy
  const hasAvailableSchedules = () => {
    const selectedStartScheduleIds = usagePolicies
      .map((p) => p.startScheduleId)
      .filter((id): id is string => id !== null);

    return activeSchedules.some((s) => !selectedStartScheduleIds.includes(s.id));
  };

  return (
    <FieldSet>
      <FieldLegend>{t('tariffs.components.usagePolicy.title')}</FieldLegend>
      <FieldDescription>{t('tariffs.components.usagePolicy.description')}</FieldDescription>
      <FieldGroup>
        {usagePolicies.map((policy, idx) => {
          const availableStartSchedules = getAvailableStartSchedules(idx);

          return (
            <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/30 border-border">
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel>{t('tariffs.components.usagePolicy.startScheduleLabel')}</FieldLabel>
                  <Select
                    value={policy.startScheduleId}
                    onChange={(value) => updateUsagePolicy(idx, { startScheduleId: value })}
                    options={availableStartSchedules.map((s) => ({ value: s.id, label: s.name }))}
                    style={{ width: '100%' }}
                    disabled={readOnly}
                  />
                </Field>
                <Field>
                  <FieldLabel>
                    {t('tariffs.components.usagePolicy.extraFinishScheduleLabel')}
                  </FieldLabel>
                  <Select
                    value={policy.extraFinishScheduleId || undefined}
                    onChange={(value) =>
                      updateUsagePolicy(idx, {
                        extraFinishScheduleId: value || null,
                      })
                    }
                    allowClear
                    disabled={readOnly}
                    options={activeSchedules.map((s) => ({ value: s.id, label: s.name }))}
                    style={{ width: '100%' }}
                    placeholder={t('tariffs.components.usagePolicy.notSetPlaceholder')}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel>{t('tariffs.components.usagePolicy.pricesByZoneLabel')}</FieldLabel>
                <FieldDescription>
                  {t('tariffs.components.usagePolicy.pricesByZoneDescription')}
                </FieldDescription>
                <div className="space-y-3 mt-2">
                  {zones.length === 0 ? (
                    <div className="text-sm text-muted-foreground p-3 border rounded-lg bg-muted/20">
                      {t('tariffs.components.usagePolicy.noZonesAvailable')}
                    </div>
                  ) : (
                    zones.map((zone) => {
                      const price = policy.pricesByZone[zone.id] ?? 0;

                      return (
                        <div key={zone.id} className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground">{zone.name}</div>
                          </div>
                          <div className="w-32">
                            <NumberInput
                              min={0}
                              value={price}
                              onChange={(value) => {
                                const newPricesByZone = {
                                  ...policy.pricesByZone,
                                  [zone.id]: value ?? 0,
                                };

                                if ((value ?? 0) === 0) {
                                  delete newPricesByZone[zone.id];
                                }

                                updateUsagePolicy(idx, { pricesByZone: newPricesByZone });
                              }}
                              placeholder="0"
                              disabled={readOnly}
                              controls={false}
                              style={{ width: '100%' }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Field>
              {!readOnly && (
                <UIButton
                  type="button"
                  variant="outline"
                  onClick={() => removeUsagePolicy(idx)}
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
          <UIButton type="button" variant="outline" onClick={addUsagePolicy} className="w-full">
            <Plus size={14} className="mr-2" />
            {t('tariffs.components.usagePolicy.addPolicy')}
          </UIButton>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
