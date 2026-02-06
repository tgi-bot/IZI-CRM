import React from 'react';
import type { FC } from 'react';
import dayjs from 'dayjs';
import { Plus, X } from 'lucide-react';
import { useIntl } from 'react-intl';
import { ExpirationRuleType, TimeUnit } from '@graphql/generated/graphql';
import type { TariffExpirationRuleForm } from '../hooks/useTariffModal';
import type { MessageKey } from '@/src/generated/messages';
import { formatDateText, getEnumLabelKey, getEnumOptions } from '@/src/components';
import {
  Button,
  DatePicker,
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldGroup,
  NumberInput,
  Select,
} from '@/src/components';

interface ExpirationConditionsSectionProps {
  expirationRules: TariffExpirationRuleForm[];
  onChange: (rules: TariffExpirationRuleForm[]) => void;
  readOnly?: boolean;
}

export const ExpirationConditionsSection: FC<ExpirationConditionsSectionProps> = ({
  expirationRules,
  onChange,
  readOnly,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const addExpirationCondition = () => {
    onChange([
      ...expirationRules,
      {
        ruleType: null,
        value: null,
        unit: null,
        fixedDate: null,
      },
    ]);
  };

  const updateExpirationCondition = (index: number, updates: Partial<TariffExpirationRuleForm>) => {
    const updated = [...expirationRules];

    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  const removeExpirationCondition = (index: number) => {
    onChange(expirationRules.filter((_, i) => i !== index));
  };

  const getExampleText = (cond: TariffExpirationRuleForm) => {
    if (!cond.ruleType) {
      return '';
    }

    if (cond.ruleType === ExpirationRuleType.TimeFromPurchase) {
      const value = cond.value || 0;
      const unit = cond.unit || TimeUnit.Days;
      const unitLabel = intl.formatMessage(
        { id: getEnumLabelKey(TimeUnit, unit) },
        { count: value }
      );

      return t('tariffs.expirationRule.example.timeFromPurchase', {
        value,
        unit: unitLabel,
      });
    }

    if (cond.ruleType === ExpirationRuleType.TimeFromFirstUse) {
      const value = cond.value || 0;
      const unit = cond.unit || TimeUnit.Days;
      const unitLabel = intl.formatMessage(
        { id: getEnumLabelKey(TimeUnit, unit) },
        { count: value }
      );

      return t('tariffs.expirationRule.example.timeFromFirstUse', {
        value,
        unit: unitLabel,
      });
    }

    if (cond.ruleType === ExpirationRuleType.TotalPlayTime) {
      const value = cond.value || 0;
      const unit = cond.unit || TimeUnit.Minutes;
      const unitLabel = intl.formatMessage(
        { id: getEnumLabelKey(TimeUnit, unit) },
        { count: value }
      );

      return t('tariffs.expirationRule.example.totalPlayTime', {
        value,
        unit: unitLabel,
      });
    }

    if (cond.ruleType === ExpirationRuleType.Uses) {
      const value = cond.value || 0;
      const usesText = intl.formatMessage(
        { id: 'tariffs.expirationRule.example.uses' },
        {
          value,
          uses:
            value === 1
              ? t('tariffs.expirationRule.example.usesSingular')
              : t('tariffs.expirationRule.example.usesPlural'),
        }
      );

      return usesText;
    }

    if (cond.ruleType === ExpirationRuleType.FixedDate) {
      if (cond.fixedDate) {
        const date = new Date(cond.fixedDate);

        if (!isNaN(date.getTime())) {
          const formattedDate = formatDateText(date.getTime(), 'short', intl.locale);

          return t('tariffs.expirationRule.example.fixedDate', { date: formattedDate });
        }
      }

      return t('tariffs.expirationRule.example.fixedDateDefault');
    }

    return '';
  };

  const ruleTypeOptions = getEnumOptions(intl, ExpirationRuleType).map((o) => ({
    value: o.value,
    label: o.label,
  }));
  const timeUnitOptions = getEnumOptions(intl, TimeUnit).map((o) => ({
    value: o.value,
    label: o.label,
  }));

  // Get available rule types for a specific condition index (exclude already selected types)
  const getAvailableRuleTypes = (currentIndex: number) => {
    const selectedTypes = expirationRules
      .map((rule, idx) => (idx !== currentIndex ? rule.ruleType : null))
      .filter((type): type is ExpirationRuleType => type !== null);

    return ruleTypeOptions.filter(
      (option) => !selectedTypes.includes(option.value as ExpirationRuleType)
    );
  };

  // Check if all rule types are selected (excluding null)
  const selectedRuleTypes = expirationRules
    .map((rule) => rule.ruleType)
    .filter((type): type is ExpirationRuleType => type !== null);
  const hasAvailableRuleTypes = selectedRuleTypes.length < ruleTypeOptions.length;

  return (
    <FieldSet>
      <FieldLegend>{t('tariffs.components.expirationConditions.title')}</FieldLegend>
      <FieldDescription>
        {t('tariffs.components.expirationConditions.description')}
      </FieldDescription>
      <FieldGroup>
        {expirationRules.map((cond, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-muted/30 border-border">
            <Select
              className="mb-3"
              showSearch={{ optionFilterProp: 'label' }}
              value={cond.ruleType || undefined}
              placeholder={t('tariffs.components.expirationConditions.ruleTypePlaceholder')}
              options={getAvailableRuleTypes(idx)}
              onChange={(value) => {
                const newType = (value || null) as ExpirationRuleType | null;
                const updates: Partial<TariffExpirationRuleForm> = {
                  ruleType: newType,
                };

                if (newType === ExpirationRuleType.FixedDate) {
                  const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');

                  updates.fixedDate = cond.fixedDate || tomorrow;
                  updates.value = null;
                  updates.unit = null;
                } else {
                  updates.fixedDate = null;
                  if (cond.value === null || cond.value === 0) {
                    updates.value = 0;
                  }

                  if (newType === ExpirationRuleType.TotalPlayTime && !cond.unit) {
                    updates.unit = TimeUnit.Minutes;
                  } else if (
                    (newType === ExpirationRuleType.TimeFromPurchase ||
                      newType === ExpirationRuleType.TimeFromFirstUse) &&
                    !cond.unit
                  ) {
                    updates.unit = TimeUnit.Days;
                  }
                }

                updateExpirationCondition(idx, updates);
              }}
              disabled={readOnly}
              style={{ width: '100%' }}
            />
            {cond.ruleType &&
              (cond.ruleType === ExpirationRuleType.TotalPlayTime ||
                cond.ruleType === ExpirationRuleType.TimeFromPurchase ||
                cond.ruleType === ExpirationRuleType.TimeFromFirstUse) && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <NumberInput
                      value={cond.value || 0}
                      onChange={(value) =>
                        updateExpirationCondition(idx, {
                          value: value ?? 0,
                        })
                      }
                      placeholder={t('tariffs.components.expirationConditions.valuePlaceholder')}
                      min={1}
                      max={2147483647}
                      disabled={readOnly}
                      controls={false}
                      style={{ width: '100%' }}
                    />
                    {cond.ruleType === ExpirationRuleType.TotalPlayTime && (
                      <Select
                        showSearch={{ optionFilterProp: 'label' }}
                        value={cond.unit || TimeUnit.Minutes}
                        onChange={(value) =>
                          updateExpirationCondition(idx, {
                            unit: value as TimeUnit,
                          })
                        }
                        disabled={readOnly}
                        options={timeUnitOptions}
                        style={{ width: '100%' }}
                      />
                    )}
                    {(cond.ruleType === ExpirationRuleType.TimeFromPurchase ||
                      cond.ruleType === ExpirationRuleType.TimeFromFirstUse) && (
                      <Select
                        showSearch={{ optionFilterProp: 'label' }}
                        value={cond.unit || TimeUnit.Days}
                        onChange={(value) =>
                          updateExpirationCondition(idx, {
                            unit: value as TimeUnit,
                          })
                        }
                        disabled={readOnly}
                        options={timeUnitOptions}
                        style={{ width: '100%' }}
                      />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{getExampleText(cond)}</p>
                </div>
              )}
            {cond.ruleType === ExpirationRuleType.Uses && (
              <div className="space-y-2">
                <NumberInput
                  value={cond.value || 0}
                  onChange={(value) =>
                    updateExpirationCondition(idx, {
                      value: value ?? 0,
                    })
                  }
                  placeholder={t(
                    'tariffs.components.expirationConditions.sessionsCountPlaceholder'
                  )}
                  min={1}
                  max={2147483647}
                  disabled={readOnly}
                  controls={false}
                  style={{ width: '100%' }}
                />
                <p className="text-xs text-muted-foreground">{getExampleText(cond)}</p>
              </div>
            )}
            {cond.ruleType === ExpirationRuleType.FixedDate && (
              <div className="space-y-2">
                <DatePicker
                  value={cond.fixedDate ? dayjs(cond.fixedDate) : null}
                  onChange={(date) => {
                    if (Array.isArray(date)) return;
                    if (date) {
                      updateExpirationCondition(idx, {
                        fixedDate: date.format('YYYY-MM-DD'),
                      });
                    } else {
                      updateExpirationCondition(idx, {
                        fixedDate: null,
                      });
                    }
                  }}
                  placeholder={t('tariffs.components.expirationConditions.datePlaceholder')}
                  className="w-full"
                  disabled={readOnly}
                  disabledDate={(current) => current && current <= dayjs().startOf('day')}
                  showToday={false}
                />
                <p className="text-xs text-muted-foreground">{getExampleText(cond)}</p>
              </div>
            )}
            {!readOnly && (
              <Button
                type="button"
                variant="outline"
                onClick={() => removeExpirationCondition(idx)}
                className="w-full mt-2 border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:border-destructive/50"
              >
                <X size={14} className="mr-2" />
                {t('actions.remove')}
              </Button>
            )}
          </div>
        ))}
        {!readOnly && hasAvailableRuleTypes && (
          <Button
            type="button"
            variant="outline"
            onClick={addExpirationCondition}
            className="w-full"
          >
            <Plus size={14} className="mr-2" />
            {t('tariffs.components.expirationConditions.addCondition')}
          </Button>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
