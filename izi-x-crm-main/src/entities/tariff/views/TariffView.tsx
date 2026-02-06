import React from 'react';
import type { FC } from 'react';
import { Card, CardContent } from '@/src/components';
import { Tag } from 'antd';
import ReactMarkdown from 'react-markdown';
import { EntitySection, EntityField, EntityMetadata } from '@/src/components';
import { Calendar, ShoppingCart } from 'lucide-react';
import type { TariffFieldsFragment } from '@graphql/generated/graphql';
import { ExpirationRuleType, PurchaseChannel, TimeUnit } from '@graphql/generated/graphql';
import { FormattedMessage, useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDate, FormattedEnum, FormattedTimeUnit } from '@/src/components';

interface TariffViewProps {
  tariff: TariffFieldsFragment;
}

export const TariffView: FC<TariffViewProps> = ({ tariff }) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const getConditionText = (rule: TariffFieldsFragment['expirationRules'][0]): React.ReactNode => {
    switch (rule.ruleType) {
      case ExpirationRuleType.TotalPlayTime: {
        const value = rule.value || 0;
        const unit = rule.unit || TimeUnit.Minutes;

        return (
          <FormattedMessage
            id="tariffs.expirationRule.example.totalPlayTime"
            values={{
              value,
              unit: <FormattedTimeUnit value={unit} count={value} />,
            }}
          />
        );
      }

      case ExpirationRuleType.Uses: {
        const value = rule.value || 0;

        return t('tariffs.expirationRule.example.uses', {
          value,
          uses:
            value === 1
              ? t('tariffs.expirationRule.example.usesSingular')
              : t('tariffs.expirationRule.example.usesPlural'),
        });
      }

      case ExpirationRuleType.TimeFromPurchase: {
        const value = rule.value || 0;
        const unit = rule.unit || TimeUnit.Days;

        return (
          <FormattedMessage
            id="tariffs.expirationRule.example.timeFromPurchase"
            values={{
              value,
              unit: <FormattedTimeUnit value={unit} count={value} />,
            }}
          />
        );
      }

      case ExpirationRuleType.TimeFromFirstUse: {
        const value = rule.value || 0;
        const unit = rule.unit || TimeUnit.Days;

        return (
          <FormattedMessage
            id="tariffs.expirationRule.example.timeFromFirstUse"
            values={{
              value,
              unit: <FormattedTimeUnit value={unit} count={value} />,
            }}
          />
        );
      }

      case ExpirationRuleType.FixedDate: {
        if (rule.fixedDate) {
          const date = new Date(rule.fixedDate);

          return (
            <FormattedMessage
              id="tariffs.expirationRule.example.fixedDate"
              values={{
                date: <FormattedDate value={date.getTime()} format="short" />,
              }}
            />
          );
        }

        return t('tariffs.expirationRule.example.fixedDateDefault');
      }

      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('tariffs.view.name')}
            value={<span className="font-medium">{tariff.name}</span>}
          />
          <EntityField
            label={t('tariffs.view.tariffGroup')}
            value={<span>{tariff.tariffGroup?.name || '—'}</span>}
          />
        </div>

        {tariff.description && (
          <EntityField
            label={t('tariffs.view.description')}
            value={
              <div className="text-sm text-foreground markdown-content">
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    h1: ({ children }) => (
                      <h1 className="text-lg font-bold mb-2 mt-4 first:mt-0">{children}</h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="text-base font-bold mb-2 mt-4 first:mt-0">{children}</h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="text-sm font-bold mb-2 mt-3 first:mt-0">{children}</h3>
                    ),
                    ul: ({ children }) => (
                      <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
                    ),
                    li: ({ children }) => <li className="ml-2">{children}</li>,
                    a: ({ href, children }) => (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline hover:text-primary/80"
                      >
                        {children}
                      </a>
                    ),
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                    em: ({ children }) => <em className="italic">{children}</em>,
                    code: ({ children, className }) => {
                      const isInline = !className;

                      return isInline ? (
                        <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">
                          {children}
                        </code>
                      ) : (
                        <code className="block bg-muted p-2 rounded text-xs font-mono overflow-x-auto mb-2">
                          {children}
                        </code>
                      );
                    },
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-border pl-4 italic my-2">
                        {children}
                      </blockquote>
                    ),
                  }}
                >
                  {tariff.description}
                </ReactMarkdown>
              </div>
            }
          />
        )}
      </div>

      {tariff.usagePolicies.length > 0 && (
        <EntitySection title={t('tariffs.view.usagePolicies')}>
          <div className="space-y-3">
            {tariff.usagePolicies.map((policy) => {
              const priceByZoneId = new Map(policy.prices.map((p) => [p.zoneId, p.price]));

              return (
                <Card key={policy.id} className="bg-muted/30">
                  <CardContent className="p-4">
                    <div className="space-y-2 mb-3">
                      <div className="text-xs text-muted-foreground">
                        <div>
                          {t('tariffs.view.startSchedule')}{' '}
                          {policy.startSchedule?.name ||
                            t('tariffs.view.scheduleId', { id: policy.startScheduleId.slice(-6) })}
                        </div>
                        {policy.extraFinishSchedule && (
                          <div>
                            {t('tariffs.view.extraFinishSchedule')}{' '}
                            {policy.extraFinishSchedule.name}
                          </div>
                        )}
                        {!policy.extraFinishSchedule && (
                          <div className="text-muted-foreground/70">
                            {t('tariffs.view.extraFinishScheduleNotSet')}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground mb-1">
                        {t('tariffs.view.pricesByZone')}
                      </div>
                      {policy.availableZones && policy.availableZones.length > 0 ? (
                        <div className="space-y-1">
                          {policy.availableZones.map((zone) => (
                            <div
                              key={zone.id}
                              className="flex items-center justify-between text-sm"
                            >
                              <span className="text-muted-foreground">{zone.name}</span>
                              <span className="font-medium">
                                {formatAmount(priceByZoneId.get(zone.id) ?? { minor: 0 })}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          {t('tariffs.view.noZonesConfigured')}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </EntitySection>
      )}

      {tariff.salesPolicies.length > 0 && (
        <EntitySection title={t('tariffs.view.salesPolicies')}>
          <div className="space-y-3">
            {tariff.salesPolicies.map((policy) => {
              return (
                <Card key={policy.id} className="bg-muted/30">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShoppingCart size={16} className="text-muted-foreground" />
                      <label className="text-xs text-muted-foreground">
                        {policy.schedule?.name ||
                          t('tariffs.view.scheduleId', { id: policy.scheduleId.slice(-6) })}
                      </label>
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground mb-1">
                        {t('tariffs.view.purchaseChannels')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {policy.purchaseChannels.length > 0 ? (
                          policy.purchaseChannels.map((channel) => (
                            <Tag key={channel} variant="outlined" className="text-xs">
                              <FormattedEnum enum={PurchaseChannel} value={channel} />
                            </Tag>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {t('tariffs.view.allChannels')}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </EntitySection>
      )}

      {tariff.expirationRules.length > 0 && (
        <EntitySection title={t('tariffs.view.expirationRules')}>
          <div className="space-y-2">
            {tariff.expirationRules.map((rule, index) => {
              return (
                <div key={rule.id || index} className="p-3 rounded-lg border bg-muted/30">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar size={14} className="text-muted-foreground" />
                    <span>{getConditionText(rule)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </EntitySection>
      )}

      <EntitySection title={t('tariffs.refundPolicy.title')}>
        <div className="space-y-3">
          <Card className="bg-muted/30">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-1">
                    {t('tariffs.refundPolicy.earlyEnd.label')}
                  </div>
                  <div className="text-sm">
                    {tariff.earlyEndTimeBehavior === 'KEEP'
                      ? t('tariffs.refundPolicy.earlyEnd.keep')
                      : t('tariffs.refundPolicy.earlyEnd.burn')}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-1">
                    {t('tariffs.refundPolicy.refund.label')}
                  </div>
                  <div className="text-sm">
                    {tariff.refundMode === null || tariff.refundMode === undefined
                      ? t('tariffs.refundPolicy.refund.disabled')
                      : t('tariffs.refundPolicy.refund.manualEndProRataRemainingValueToBonus')}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </EntitySection>

      <EntityMetadata
        items={[
          { label: t('tariffs.view.tariffId'), value: tariff.id },
          {
            label: t('tariffs.view.created'),
            value: <FormattedDate value={tariff.createdAt} format="short" />,
          },
          {
            label: t('tariffs.view.updated'),
            value: <FormattedDate value={tariff.updatedAt} format="short" />,
          },
        ]}
      />
    </div>
  );
};
