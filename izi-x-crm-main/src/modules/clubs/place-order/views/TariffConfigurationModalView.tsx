import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Ticket } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Select,
} from '@/src/components';
import { Space } from 'antd';
import { NumberInput } from '@/src/components';
import { useQuery } from '@apollo/client/react';
import {
  GetTariffDocument,
  type GetTariffQuery,
  type GetTariffQueryVariables,
  TariffFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useFormatters } from '@/src/components';
import { TimeUnit } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

function toNumberSafe(value: unknown, fallback: number): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'bigint') return Number(value.toString());
  const n = Number(String(value));

  return Number.isFinite(n) ? n : fallback;
}

interface TariffConfigurationModalViewProps {
  isOpen: boolean;
  tariffId: string;
  initialUsagePolicyId?: string;
  initialZoneId?: string;
  initialPurchaseMultiplier?: number;
  isEditMode?: boolean;
  deviceZoneId?: string | null;
  deviceZoneReadonly?: boolean;
  onClose: () => void;
  onConfirm: (usagePolicyId: string, zoneId: string, purchaseMultiplier: number) => void;
}
export const TariffConfigurationModalView: FC<TariffConfigurationModalViewProps> = ({
  isOpen,
  tariffId,
  initialUsagePolicyId,
  initialZoneId,
  initialPurchaseMultiplier,
  isEditMode = false,
  deviceZoneId,
  deviceZoneReadonly = false,
  onClose,
  onConfirm,
}) => {
  const intl = useIntl();
  const formatters = useFormatters();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const { data: tariffData, loading: tariffLoading } = useQuery<
    GetTariffQuery,
    GetTariffQueryVariables
  >(GetTariffDocument, {
    variables: { id: tariffId },
    skip: !tariffId || !isOpen,
    fetchPolicy: 'cache-first',
  });
  const tariff = tariffData?.tariff
    ? getFragmentData(TariffFieldsFragmentDoc, tariffData.tariff)
    : null;
  const tariffUsagePolicies = useMemo(() => {
    return tariff?.usagePolicies || [];
  }, [tariff]);
  const totalPlayTimeRule = useMemo(() => {
    if (!tariff) return null;

    return tariff.expirationRules?.find((rule) => rule.ruleType === 'TOTAL_PLAY_TIME') || null;
  }, [tariff]);
  const showMultiplier = totalPlayTimeRule !== null;
  const [selectedUsagePolicyId, setSelectedUsagePolicyId] = useState<string>(
    initialUsagePolicyId || ''
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>(initialZoneId || '');
  const [purchaseMultiplier, setPurchaseMultiplier] = useState<number>(
    toNumberSafe(initialPurchaseMultiplier, showMultiplier ? 1 : 1)
  );
  const timeInitializedRef = useRef(false);
  const isInitializedRef = useRef(false);
  const [timeInMinutes, setTimeInMinutes] = useState<number>(() => {
    if (!totalPlayTimeRule || !showMultiplier) return 0;
    const baseMinutes =
      totalPlayTimeRule.unit === TimeUnit.Hours
        ? totalPlayTimeRule.value * 60
        : totalPlayTimeRule.unit === TimeUnit.Days
          ? totalPlayTimeRule.value * 24 * 60
          : totalPlayTimeRule.value;

    return baseMinutes * toNumberSafe(initialPurchaseMultiplier, 1);
  });
  const baseMinutes = useMemo(() => {
    if (!totalPlayTimeRule) return 0;
    if (totalPlayTimeRule.unit === TimeUnit.Hours) {
      return totalPlayTimeRule.value * 60;
    }

    if (totalPlayTimeRule.unit === TimeUnit.Days) {
      return totalPlayTimeRule.value * 24 * 60;
    }

    return totalPlayTimeRule.value;
  }, [totalPlayTimeRule]);
  const convertMinutesToOriginalUnit = useMemo(() => {
    if (!totalPlayTimeRule) return (minutes: number) => minutes;
    const unit = totalPlayTimeRule.unit || TimeUnit.Minutes;

    return (minutes: number) => {
      if (unit === TimeUnit.Hours) {
        return minutes / 60;
      }

      if (unit === TimeUnit.Days) {
        return minutes / (24 * 60);
      }

      return minutes;
    };
  }, [totalPlayTimeRule]);
  const convertOriginalUnitToMinutes = useMemo(() => {
    if (!totalPlayTimeRule) return (value: number) => value;
    const unit = totalPlayTimeRule.unit || TimeUnit.Minutes;

    return (value: number) => {
      if (unit === TimeUnit.Hours) {
        return value * 60;
      }

      if (unit === TimeUnit.Days) {
        return value * 24 * 60;
      }

      return value;
    };
  }, [totalPlayTimeRule]);
  const displayUnit = useMemo(() => {
    if (!totalPlayTimeRule) return TimeUnit.Minutes;

    return totalPlayTimeRule.unit || TimeUnit.Minutes;
  }, [totalPlayTimeRule]);
  const displayValue = useMemo(() => {
    return convertMinutesToOriginalUnit(timeInMinutes);
  }, [timeInMinutes, convertMinutesToOriginalUnit]);
  const baseValueInOriginalUnit = useMemo(() => {
    if (!totalPlayTimeRule) return 0;

    return totalPlayTimeRule.value || 0;
  }, [totalPlayTimeRule]);
  const formatTime = useCallback(
    (minutes: number) => {
      if (!totalPlayTimeRule) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;

        if (hours > 0 && mins > 0) {
          return `${hours} ${t('formatters.time.hoursShort')} ${mins} ${t('formatters.time.minutesShort')}`;
        }

        if (hours > 0) {
          return `${hours} ${t('formatters.time.hoursShort')}`;
        }

        return `${mins} ${t('formatters.time.minutesShort')}`;
      }

      const valueInOriginalUnit = convertMinutesToOriginalUnit(minutes);
      const unitLabel = formatters.formatTimeUnitLabelWithCount(
        displayUnit,
        Math.round(valueInOriginalUnit)
      );

      if (displayUnit === TimeUnit.Days || displayUnit === TimeUnit.Hours) {
        const rounded =
          displayUnit === TimeUnit.Days
            ? Math.round(valueInOriginalUnit)
            : Math.round(valueInOriginalUnit * 10) / 10;

        return `${rounded} ${unitLabel}`;
      }

      return `${Math.round(valueInOriginalUnit)} ${unitLabel}`;
    },
    [totalPlayTimeRule, convertMinutesToOriginalUnit, displayUnit, intl, t]
  );
  const handleTimeChangeInOriginalUnit = (value: number | null) => {
    if (!showMultiplier || baseMinutes <= 0 || !value) return;
    const newTimeInMinutes = convertOriginalUnitToMinutes(value);
    const roundedToStep = Math.round(newTimeInMinutes / baseMinutes) * baseMinutes;
    const finalTime = Math.max(baseMinutes, roundedToStep);

    setTimeInMinutes(finalTime);
    const newMultiplier = Math.max(1, Math.round(finalTime / baseMinutes));

    setPurchaseMultiplier(newMultiplier);
  };

  const handleTimeBlurInOriginalUnit = () => {
    if (!showMultiplier || baseMinutes <= 0) return;
    const newMultiplier = Math.max(1, Math.round(timeInMinutes / baseMinutes));
    const roundedTime = newMultiplier * baseMinutes;

    setTimeInMinutes(roundedTime);
    setPurchaseMultiplier(newMultiplier);
  };

  const materializedRules = useMemo(() => {
    if (!tariff || !showMultiplier) return [];
    const rules: Array<{ type: string; original: string; materialized: string }> = [];

    tariff.expirationRules?.forEach((rule) => {
      if (rule.ruleType === 'TIME_FROM_PURCHASE') {
        const value = rule.value || 0;
        const unit = rule.unit as TimeUnit | null | undefined;
        const unitLabel = unit ? formatters.formatTimeUnitLabelWithCount(unit, value) : '';

        rules.push({
          type: 'TIME_FROM_PURCHASE',
          original: `${value} ${unitLabel}`,
          materialized: `${value} ${unitLabel} ${t('placeOrder.tariffConfiguration.unchanged')}`,
        });
      } else if (rule.ruleType === 'TIME_FROM_FIRST_USE') {
        const value = rule.value || 0;
        const unit = rule.unit as TimeUnit | null | undefined;
        const originalUnitLabel = unit ? formatters.formatTimeUnitLabelWithCount(unit, value) : '';

        rules.push({
          type: 'TIME_FROM_FIRST_USE',
          original: `${value} ${originalUnitLabel}`,
          materialized: `${value} ${originalUnitLabel} ${t('placeOrder.tariffConfiguration.unchanged')}`,
        });
      } else if (rule.ruleType === 'USES') {
        rules.push({
          type: 'USES',
          original: `${rule.value} ${t('placeOrder.tariffConfiguration.rules.uses')}`,
          materialized: `${rule.value} ${t('placeOrder.tariffConfiguration.rules.uses')} ${t('placeOrder.tariffConfiguration.unchanged')}`,
        });
      } else if (rule.ruleType === 'FIXED_DATE' && rule.fixedDate) {
        const date = new Date(rule.fixedDate);

        rules.push({
          type: 'FIXED_DATE',
          original: date.toLocaleDateString('ru-RU'),
          materialized:
            date.toLocaleDateString('ru-RU') + ` ${t('placeOrder.tariffConfiguration.unchanged')}`,
        });
      }
    });

    return rules;
  }, [tariff, purchaseMultiplier, showMultiplier, t]);
  const selectedUsagePolicy = useMemo(() => {
    return tariffUsagePolicies.find((up) => up.id === selectedUsagePolicyId);
  }, [tariffUsagePolicies, selectedUsagePolicyId]);
  const availableZones = useMemo(() => {
    return selectedUsagePolicy?.availableZones ?? [];
  }, [selectedUsagePolicy]);

  useEffect(() => {
    if (isOpen && tariffUsagePolicies.length > 0 && !isInitializedRef.current) {
      isInitializedRef.current = true;
      if (initialUsagePolicyId && initialZoneId) {
        setSelectedUsagePolicyId(initialUsagePolicyId);
        setSelectedZoneId(initialZoneId);
      } else if (!selectedUsagePolicyId) {
        const firstPolicy = tariffUsagePolicies[0];

        setSelectedUsagePolicyId(firstPolicy.id);
        const firstAvailableZone = firstPolicy.availableZones?.[0];

        if (firstAvailableZone) {
          setSelectedZoneId(firstAvailableZone.id);
        }
      }
    }

    if (!isOpen) {
      isInitializedRef.current = false;
    }
  }, [isOpen, tariffUsagePolicies, initialUsagePolicyId, initialZoneId, selectedUsagePolicyId]);
  useEffect(() => {
    if (isOpen && showMultiplier && baseMinutes > 0) {
      const multiplier = toNumberSafe(initialPurchaseMultiplier, 1);

      setPurchaseMultiplier(multiplier);
      setTimeInMinutes(baseMinutes * multiplier);
    }
  }, [isOpen, showMultiplier, baseMinutes, initialPurchaseMultiplier]);
  useEffect(() => {
    if (!isOpen) {
      timeInitializedRef.current = false;
    }
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) {
      setSelectedUsagePolicyId(initialUsagePolicyId || '');
      setSelectedZoneId(initialZoneId || '');
      setPurchaseMultiplier(toNumberSafe(initialPurchaseMultiplier, 1));
    }
  }, [isOpen]);
  useEffect(() => {
    if (selectedUsagePolicy && availableZones.length > 0) {
      if (deviceZoneId) {
        const hasDeviceZone = availableZones.some((zone) => zone.id === deviceZoneId);

        if (hasDeviceZone) {
          setSelectedZoneId(deviceZoneId);

          return;
        }
      }

      if (!availableZones.find((z) => z.id === selectedZoneId)) {
        setSelectedZoneId(availableZones[0].id);
      }

      if (availableZones.length === 1 && !selectedZoneId) {
        setSelectedZoneId(availableZones[0].id);
      }
    }
  }, [selectedUsagePolicy, availableZones, deviceZoneId, selectedZoneId]);
  const handleConfirm = () => {
    if (selectedUsagePolicyId && selectedZoneId) {
      const finalMultiplier = showMultiplier ? purchaseMultiplier : 1;

      if (finalMultiplier > 0) {
        onConfirm(selectedUsagePolicyId, selectedZoneId, finalMultiplier);
        onClose();
      }
    }
  };

  const selectedPriceAmount = useMemo(() => {
    if (!selectedUsagePolicy || !selectedZoneId) return null;

    return selectedUsagePolicy.prices.find((p) => p.zoneId === selectedZoneId)?.price ?? null;
  }, [selectedUsagePolicy, selectedZoneId]);
  const selectedPriceMinor = selectedPriceAmount
    ? toNumberSafe(selectedPriceAmount.minor, 0)
    : null;
  const effectiveMultiplier = showMultiplier ? purchaseMultiplier : 1;
  const totalMinor =
    selectedPriceMinor !== null && effectiveMultiplier > 0
      ? selectedPriceMinor * effectiveMultiplier
      : null;

  if (tariffLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>{t('placeOrder.tariffConfiguration.title')}</DialogTitle>
            <DialogDescription>{t('common.loading')}</DialogDescription>
          </DialogHeader>
          <div className="py-4 text-center text-sm text-muted-foreground">
            {t('common.loading')}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!tariff) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent ref={dialogContentRef} className="max-w-md p-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4" showCloseButton={true}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0">
              <Ticket size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle>{t('placeOrder.tariffConfiguration.title')}</DialogTitle>
              <DialogDescription>{tariff.name}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="px-6 pb-4 space-y-4 overflow-y-auto flex-1">
          {tariffUsagePolicies.length > 1 && (
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('placeOrder.tariffConfiguration.usagePolicy')}
              </label>
              <Select
                value={selectedUsagePolicyId || undefined}
                onChange={setSelectedUsagePolicyId}
                options={tariffUsagePolicies.map((up) => ({
                  value: up.id,
                  label: up.startSchedule?.name || `Configuration ${up.id.slice(-6)}`,
                }))}
                style={{ width: '100%' }}
                placeholder={t('placeOrder.tariffConfiguration.usagePolicyPlaceholder')}
              />
            </div>
          )}
          {tariffUsagePolicies.length === 1 && selectedUsagePolicy && (
            <div className="text-sm text-muted-foreground">
              {t('placeOrder.tariffConfiguration.usagePolicy')}:{' '}
              {selectedUsagePolicy.startSchedule?.name || t('placeOrder.cart.tariffConfiguration')}
            </div>
          )}
          {selectedUsagePolicy && (
            <div className="space-y-2">
              {availableZones.length > 1 ? (
                <>
                  <label className="text-sm font-medium">
                    {t('placeOrder.tariffConfiguration.zone')}
                  </label>
                  <Select
                    value={selectedZoneId || undefined}
                    onChange={setSelectedZoneId}
                    options={availableZones.map((zone) => ({
                      value: zone.id,
                      label: zone.name,
                    }))}
                    style={{ width: '100%' }}
                    placeholder={t('placeOrder.tariffConfiguration.zonePlaceholder')}
                    disabled={deviceZoneReadonly && deviceZoneId === selectedZoneId}
                  />
                </>
              ) : availableZones.length === 1 ? (
                <div className="text-sm text-muted-foreground">
                  {t('placeOrder.tariffConfiguration.zone')}: {availableZones[0].name}
                </div>
              ) : null}
            </div>
          )}
          {showMultiplier && totalPlayTimeRule && (
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('placeOrder.tariffConfiguration.playTime')}
              </label>
              <Space.Compact style={{ width: '100%' }}>
                <NumberInput
                  value={displayValue}
                  onChange={handleTimeChangeInOriginalUnit}
                  onBlur={handleTimeBlurInOriginalUnit}
                  min={baseValueInOriginalUnit}
                  step={baseValueInOriginalUnit}
                  style={{ flex: 1 }}
                  placeholder={t('placeOrder.tariffConfiguration.playTimePlaceholder')}
                  controls={true}
                />
                <span className="px-3 flex items-center bg-muted border border-l-0 rounded-r-md text-sm text-muted-foreground">
                  {formatters.formatTimeUnitLabelWithCount(displayUnit, Math.round(displayValue))}
                </span>
              </Space.Compact>
              <div className="text-xs text-muted-foreground">
                {intl.formatMessage(
                  { id: 'placeOrder.tariffConfiguration.step' },
                  { time: formatTime(baseMinutes) }
                )}
                .{' '}
                {intl.formatMessage(
                  { id: 'placeOrder.tariffConfiguration.selected' },
                  {
                    time: formatTime(timeInMinutes),
                    multiplier: purchaseMultiplier,
                    baseTime: formatTime(baseMinutes),
                  }
                )}
              </div>
            </div>
          )}
          {showMultiplier && materializedRules.length > 0 && (
            <div className="pt-2 border-t space-y-2">
              <div className="text-sm font-medium">
                {t('placeOrder.tariffConfiguration.otherRules')}
              </div>
              <div className="space-y-1 text-xs">
                {materializedRules.map((rule, index) => (
                  <div key={index} className="flex justify-between text-muted-foreground">
                    <span>
                      {rule.type === 'TIME_FROM_PURCHASE'
                        ? t('placeOrder.tariffConfiguration.rules.timeFromPurchase')
                        : rule.type === 'TIME_FROM_FIRST_USE'
                          ? t('placeOrder.tariffConfiguration.rules.timeFromFirstUse')
                          : rule.type === 'USES'
                            ? t('placeOrder.tariffConfiguration.rules.uses')
                            : t('placeOrder.tariffConfiguration.rules.fixedDate')}
                      :
                    </span>
                    <span className="font-medium">{rule.materialized}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {selectedPriceAmount && selectedPriceMinor !== null && selectedPriceMinor > 0 && (
            <div className="pt-2 border-t space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  {t('placeOrder.tariffConfiguration.pricePerUnit')}:
                </span>
                <span className="text-sm font-medium">{formatAmount(selectedPriceAmount)}</span>
              </div>
              {totalMinor !== null && purchaseMultiplier > 1 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">
                    {t('placeOrder.tariffConfiguration.total')}:
                  </span>
                  <span className="text-lg font-bold">{formatAmount({ minor: totalMinor })}</span>
                </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter className="p-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('placeOrder.tariffConfiguration.cancel')}
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={handleConfirm}
            disabled={
              !selectedUsagePolicyId ||
              !selectedZoneId ||
              (showMultiplier && purchaseMultiplier <= 0)
            }
          >
            {isEditMode
              ? t('placeOrder.tariffConfiguration.save')
              : t('placeOrder.tariffConfiguration.add')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
