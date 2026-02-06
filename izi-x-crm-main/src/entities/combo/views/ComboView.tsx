import React, { useMemo } from 'react';
import type { FC } from 'react';
import { Tag } from 'antd';
import ReactMarkdown from 'react-markdown';
import { EntitySection, EntityField, EntityMetadata, EntityListItem } from '@/src/components';
import { Coins, Archive, Gift, Calendar } from 'lucide-react';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';
import { PurchaseChannel } from '@graphql/generated/graphql';
import { Media } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { FormattedDate, FormattedEnum } from '@/src/components';
import { formatStatusBadgeStyle } from '@/src/components';

interface ComboViewProps {
  combo: ComboFieldsFragment;
}

export const ComboView: FC<ComboViewProps> = ({ combo }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const isArchived = combo.deletedAt !== null && combo.deletedAt !== undefined;
  const uniqueChannels = useMemo(
    () => Array.from(new Set(combo.purchaseChannels)),
    [combo.purchaseChannels]
  );

  const handleItemClick = (item: { type: 'product' | 'tariff'; id: string }) => {
    if (item.type === 'product') {
      push(EntityType.PRODUCT, { id: item.id });
    } else {
      push(EntityType.CLUB_TARIFF, { id: item.id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-4">
          <EntityField
            label={t('combos.view.name')}
            value={<span className="font-medium">{combo.name}</span>}
          />
          <EntityField
            label={t('combos.view.price')}
            icon={Coins}
            value={<span className="font-medium">{formatAmount(combo.price)}</span>}
          />
          {Number(combo.originalPrice.minor) > 0 && (
            <EntityField
              label={t('combos.view.originalPrice')}
              value={
                <span className="font-medium line-through text-muted-foreground">
                  {formatAmount(combo.originalPrice)}
                </span>
              }
            />
          )}
          {Number(combo.savings.minor) > 0 && (
            <EntityField
              label={t('combos.view.savings')}
              icon={Gift}
              value={
                <span className="font-medium text-success">{formatAmount(combo.savings)}</span>
              }
            />
          )}
          {combo.availableStock !== null && combo.availableStock !== undefined && (
            <EntityField
              label={t('combos.view.availableStock')}
              value={
                <span className="font-medium text-sm">
                  {(() => {
                    const stockValue =
                      typeof combo.availableStock === 'bigint'
                        ? Number(combo.availableStock)
                        : combo.availableStock;

                    return stockValue === 0
                      ? t('combos.view.outOfStock')
                      : intl.formatMessage(
                          { id: 'combos.view.availableStockCount' },
                          { count: stockValue }
                        );
                  })()}
                </span>
              }
            />
          )}
          <EntityField
            label={t('combos.view.status')}
            icon={Archive}
            value={
              <Tag
                variant="outlined"
                style={
                  isArchived ? formatStatusBadgeStyle('neutral') : formatStatusBadgeStyle('success')
                }
              >
                {isArchived ? t('combos.view.archived') : t('combos.view.active')}
              </Tag>
            }
          />
          {combo.saleStartDate && (
            <EntityField
              label={t('combos.view.saleStartDate')}
              icon={Calendar}
              value={
                <span className="text-sm font-medium">
                  <FormattedDate value={new Date(combo.saleStartDate).getTime()} format="short" />
                </span>
              }
            />
          )}
          {combo.saleEndDate && (
            <EntityField
              label={t('combos.view.saleEndDate')}
              icon={Calendar}
              value={
                <span className="text-sm font-medium">
                  <FormattedDate value={new Date(combo.saleEndDate).getTime()} format="short" />
                </span>
              }
            />
          )}
        </div>
        {combo.image?.url && (
          <div className="flex items-start justify-end">
            <Media
              src={combo.image.url}
              alt={combo.name}
              className="w-40 h-40 object-cover rounded-lg border"
            />
          </div>
        )}
      </div>

      {combo.description && (
        <EntitySection title={t('combos.view.description')}>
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
              {combo.description}
            </ReactMarkdown>
          </div>
        </EntitySection>
      )}

      {(combo.tariffs.length > 0 || combo.products.length > 0) && (
        <EntitySection title={t('combos.view.composition')}>
          <div className="space-y-2">
            {combo.tariffs.map((tariffItem) => {
              const base = tariffItem.usagePolicy.prices.find(
                (p) => p.zoneId === tariffItem.zoneId
              );
              const baseMinorRaw = base?.price.minor ?? null;
              const purchaseMultiplierValue =
                typeof tariffItem.purchaseMultiplier === 'bigint'
                  ? Number(tariffItem.purchaseMultiplier)
                  : Number(tariffItem.purchaseMultiplier || 1);
              const quantityValue =
                typeof tariffItem.quantity === 'bigint'
                  ? Number(tariffItem.quantity)
                  : Number(tariffItem.quantity || 1);
              const baseMinor =
                baseMinorRaw !== null
                  ? typeof baseMinorRaw === 'bigint'
                    ? Number(baseMinorRaw)
                    : Number(baseMinorRaw)
                  : null;
              const purchaseMultiplier = purchaseMultiplierValue || 1;
              const quantity = quantityValue || 1;
              const totalMinor =
                baseMinor !== null ? baseMinor * purchaseMultiplier * quantity : null;

              return (
                <EntityListItem
                  key={tariffItem.id}
                  primaryText={
                    <div className="space-y-1">
                      <div>{`${t('combos.view.tariff')}: ${tariffItem.tariff.name}`}</div>
                      {tariffItem.zone && (
                        <div className="text-xs text-muted-foreground">
                          {t('combos.view.zone')}: {tariffItem.zone.name}
                        </div>
                      )}
                      {purchaseMultiplierValue > 1 && (
                        <div className="text-xs text-muted-foreground">
                          {t('combos.view.purchaseMultiplier')}: {purchaseMultiplierValue}x
                        </div>
                      )}
                      {totalMinor !== null && (
                        <div className="text-xs text-muted-foreground">
                          {t('combos.view.price')}: {formatAmount({ minor: totalMinor })}
                          {(purchaseMultiplierValue > 1 || quantityValue > 1) && (
                            <span className="ml-1">
                              ({formatAmount({ minor: baseMinor })}
                              {purchaseMultiplierValue > 1 && <> × {purchaseMultiplierValue}</>}
                              {quantityValue > 1 && <> × {quantityValue}</>})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  }
                  rightContent={
                    <div className="font-semibold text-sm">
                      {intl.formatMessage({ id: 'combos.view.quantity' }, { count: quantityValue })}
                    </div>
                  }
                  onClick={() => handleItemClick({ type: 'tariff', id: tariffItem.tariffId })}
                />
              );
            })}
            {combo.products.map((productItem) => {
              const quantityValue =
                typeof productItem.quantity === 'bigint'
                  ? Number(productItem.quantity)
                  : productItem.quantity;

              return (
                <EntityListItem
                  key={productItem.id}
                  primaryText={`${t('combos.view.product')}: ${productItem.product.name}`}
                  rightContent={
                    <div className="font-semibold text-sm">
                      {intl.formatMessage({ id: 'combos.view.quantity' }, { count: quantityValue })}
                    </div>
                  }
                  onClick={() => handleItemClick({ type: 'product', id: productItem.productId })}
                />
              );
            })}
          </div>
        </EntitySection>
      )}

      {uniqueChannels.length > 0 && (
        <EntitySection title={t('combos.view.display')}>
          <div className="flex flex-wrap gap-1.5">
            {uniqueChannels.map((channel) => (
              <Tag key={channel} variant="outlined">
                <FormattedEnum enum={PurchaseChannel} value={channel} />
              </Tag>
            ))}
          </div>
        </EntitySection>
      )}

      <EntityMetadata
        items={[
          { label: t('combos.view.comboId'), value: combo.id },
          ...(combo.createdAt
            ? [
                {
                  label: t('combos.view.created'),
                  value: (
                    <FormattedDate value={new Date(combo.createdAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
          ...(combo.updatedAt
            ? [
                {
                  label: t('combos.view.updated'),
                  value: (
                    <FormattedDate value={new Date(combo.updatedAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
