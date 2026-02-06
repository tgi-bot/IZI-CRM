import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { ShoppingBag, RotateCcw, X, Edit2 } from 'lucide-react';
import { Button, Card, CardContent, Separator, ClientSelect, ConfirmModal } from '@/src/components';
import { Input, Tag } from 'antd';
import { EmptyState } from '@/src/components';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import type { PlaceOrderFormState, CartItem } from '../types';
import { CatalogItemType } from '../types';
import { Media } from '@/src/components';
import { Image as ImageIcon } from 'lucide-react';
import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  GetProductDocument,
  GetComboDocument,
  GetTariffDocument,
  type GetProductQuery,
  type GetProductQueryVariables,
  type GetComboQuery,
  type GetComboQueryVariables,
  type GetTariffQuery,
  type GetTariffQueryVariables,
  ProductFieldsFragmentDoc,
  ComboFieldsFragmentDoc,
  TariffFieldsFragmentDoc,
  type ProductFieldsFragment,
  type ComboFieldsFragment,
  type TariffFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import type { MessageKey } from '@/src/generated/messages';

interface CartPanelViewProps {
  form: PlaceOrderFormState;
  loading: boolean;
  canSubmit: boolean;
  onClientChange: (clientId: string | undefined) => void;
  onItemCommentChange: (itemIndex: number, comment: string) => void;
  onRemove: (itemIndex: number) => void;
  onClear: () => void;
  onSubmit: () => void;
  onEditTariffConfiguration?: (itemIndex: number, tariffId: string) => void;
  clientDisabled?: boolean;
}
interface CartItemViewProps {
  item: CartItem;
  index: number;
  onRemove: (index: number) => void;
  onItemCommentChange: (index: number, comment: string) => void;
  onEditTariffConfiguration?: (index: number, tariffId: string) => void;
  onPriceChange?: (index: number, priceMinor: number) => void;
}
function toNumberSafe(value: unknown, fallback: number): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'bigint') return Number(value.toString());
  const n = Number(String(value));

  return Number.isFinite(n) ? n : fallback;
}

function CartItemView({
  item,
  index,
  onRemove,
  onItemCommentChange,
  onEditTariffConfiguration,
  onPriceChange,
}: CartItemViewProps) {
  const intl = useIntl();
  const apolloClient = useApolloClient();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const productFromCache = useMemo(() => {
    if (!item.productId) return null;
    try {
      const cacheId = apolloClient.cache.identify({ __typename: 'Product', id: item.productId });

      if (!cacheId) return null;

      return apolloClient.cache.readFragment<ProductFieldsFragment>({
        id: cacheId,
        fragment: ProductFieldsFragmentDoc,
      });
    } catch {
      return null;
    }
  }, [item.productId]);
  const comboFromCache = useMemo(() => {
    if (!item.comboId) return null;
    try {
      const cacheId = apolloClient.cache.identify({ __typename: 'Combo', id: item.comboId });

      if (!cacheId) return null;

      return apolloClient.cache.readFragment<ComboFieldsFragment>({
        id: cacheId,
        fragment: ComboFieldsFragmentDoc,
      });
    } catch {
      return null;
    }
  }, [item.comboId]);
  const tariffFromCache = useMemo(() => {
    if (!item.tariffId) return null;
    try {
      const cacheId = apolloClient.cache.identify({ __typename: 'Tariff', id: item.tariffId });

      if (!cacheId) return null;

      return apolloClient.cache.readFragment<TariffFieldsFragment>({
        id: cacheId,
        fragment: TariffFieldsFragmentDoc,
      });
    } catch {
      return null;
    }
  }, [item.tariffId]);
  // Fallback to query only if data is not in cache
  const productQuery = useQuery<GetProductQuery, GetProductQueryVariables>(GetProductDocument, {
    variables: { id: item.productId! },
    skip: !item.productId || !!productFromCache,
    fetchPolicy: 'cache-first',
  });
  const comboQuery = useQuery<GetComboQuery, GetComboQueryVariables>(GetComboDocument, {
    variables: { id: item.comboId! },
    skip: !item.comboId || !!comboFromCache,
    fetchPolicy: 'cache-first',
  });
  const tariffQuery = useQuery<GetTariffQuery, GetTariffQueryVariables>(GetTariffDocument, {
    variables: { id: item.tariffId! },
    skip: !item.tariffId || !!tariffFromCache,
    fetchPolicy: 'cache-first',
  });
  const tariff = useMemo(() => {
    return (
      tariffFromCache ||
      (tariffQuery.data?.tariff
        ? getFragmentData(TariffFieldsFragmentDoc, tariffQuery.data.tariff)
        : null)
    );
  }, [tariffFromCache, tariffQuery.data]);
  const canEditTariff = useMemo(() => {
    if (!item.tariffId || !tariff || !item.usagePolicyId || !item.zoneId) return false;
    const usagePolicyIdStr = String(item.usagePolicyId);

    // Check if there are multiple usage policies
    if (tariff.usagePolicies && tariff.usagePolicies.length > 1) {
      return true;
    }

    // Check if there are multiple zones for current usage policy
    const currentPolicy = tariff.usagePolicies?.find((p) => {
      const pId = String(p.id);

      return pId === usagePolicyIdStr;
    });

    if (currentPolicy && currentPolicy.availableZones && currentPolicy.availableZones.length > 1) {
      return true;
    }

    // Check if there is TOTAL_PLAY_TIME rule (allows editing multiplier)
    const hasTotalPlayTime = tariff.expirationRules?.some(
      (rule) => rule.ruleType === 'TOTAL_PLAY_TIME'
    );

    if (hasTotalPlayTime) {
      return true;
    }

    return false;
  }, [item.tariffId, item.usagePolicyId, item.zoneId, tariff]);
  const itemData = useMemo(() => {
    // Use cached data if available, otherwise use query data
    const product =
      productFromCache ||
      (productQuery.data?.product
        ? getFragmentData(ProductFieldsFragmentDoc, productQuery.data.product)
        : null);

    if (item.productId && product) {
      return {
        name: product.name,
        priceMinor: toNumberSafe(product.price.minor, 0),
        image: product.image?.url,
        type: CatalogItemType.Product,
      };
    }

    // Use cached data if available, otherwise use query data
    const combo =
      comboFromCache ||
      (comboQuery.data?.combo
        ? getFragmentData(ComboFieldsFragmentDoc, comboQuery.data.combo)
        : null);

    if (item.comboId && combo) {
      return {
        name: combo.name,
        priceMinor: toNumberSafe(combo.price.minor, 0),
        image: combo.image?.url,
        type: CatalogItemType.Combo,
      };
    }

    if (item.tariffId && tariff) {
      let priceMinor = 0;

      if (item.usagePolicyId && item.zoneId) {
        const usagePolicyIdStr =
          typeof item.usagePolicyId === 'bigint'
            ? String(item.usagePolicyId)
            : String(item.usagePolicyId);
        const zoneIdStr = String(item.zoneId);
        const policy = tariff.usagePolicies?.find((p) => {
          const pId = String(p.id);

          return pId === usagePolicyIdStr;
        });

        if (policy) {
          const pricePerUnitAmount = policy.prices.find((p) => {
            const pZoneId = String(p.zoneId);

            return pZoneId === zoneIdStr;
          })?.price;
          const multiplier = toNumberSafe(
            (item as unknown as { purchaseMultiplier?: unknown }).purchaseMultiplier ?? 1,
            1
          );
          const perUnitMinor = pricePerUnitAmount
            ? toNumberSafe((pricePerUnitAmount as unknown as { minor?: unknown }).minor, 0)
            : 0;

          if (pricePerUnitAmount && perUnitMinor > 0 && multiplier > 0) {
            priceMinor = perUnitMinor * multiplier;
          }
        }
      }

      let priceDisplay: string | undefined;

      if ((!item.usagePolicyId || !item.zoneId || priceMinor <= 0) && tariff.priceRange) {
        const min = formatAmount(tariff.priceRange.min);
        const max = formatAmount(tariff.priceRange.max);

        priceDisplay =
          tariff.priceRange.min.minor !== tariff.priceRange.max.minor ? `${min} - ${max}` : min;
      }

      return {
        name: tariff.name,
        priceMinor,
        priceDisplay,
        image: undefined,
        type: CatalogItemType.Tariff,
        usagePolicy: (() => {
          const usagePolicyIdStr =
            typeof item.usagePolicyId === 'bigint'
              ? String(item.usagePolicyId)
              : String(item.usagePolicyId);

          return tariff.usagePolicies?.find((p) => {
            const pId = String(p.id);

            return pId === usagePolicyIdStr;
          });
        })(),
        zone: (() => {
          const usagePolicyIdStr =
            typeof item.usagePolicyId === 'bigint'
              ? String(item.usagePolicyId)
              : String(item.usagePolicyId);
          const zoneIdStr =
            typeof item.zoneId === 'bigint' ? String(item.zoneId) : String(item.zoneId);

          return tariff.usagePolicies
            ?.find((p) => {
              const pId = String(p.id);

              return pId === usagePolicyIdStr;
            })
            ?.availableZones?.find((z) => {
              const zId = String(z.id);

              return zId === zoneIdStr;
            });
        })(),
      };
    }

    return null;
  }, [
    item.productId,
    item.comboId,
    item.tariffId,
    item.usagePolicyId,
    item.zoneId,
    item.purchaseMultiplier === undefined ? undefined : String(item.purchaseMultiplier),
    productFromCache,
    productQuery.data,
    comboFromCache,
    comboQuery.data,
    tariff,
    formatAmount,
  ]);
  const prevPriceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (itemData && onPriceChange && itemData.priceMinor !== prevPriceRef.current) {
      prevPriceRef.current = itemData.priceMinor;
      onPriceChange(index, itemData.priceMinor);
    }
  }, [itemData?.priceMinor, index, onPriceChange]);
  if (!itemData) return null;
  const quantity = toNumberSafe((item as unknown as { quantity: unknown }).quantity, 0);
  const itemTotalMinor = itemData.priceMinor * quantity;
  const itemType = itemData.type;

  return (
    <Card
      key={`${itemType}-${item.productId || item.comboId || item.tariffId}-${index}`}
      className="overflow-hidden"
    >
      <CardContent className="p-3">
        <div className="flex gap-2">
          <div className="w-12 h-[3.625rem] rounded-lg flex-shrink-0 bg-muted overflow-hidden">
            {itemData.image ? (
              <Media
                src={itemData.image}
                alt={itemData.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ImageIcon size={16} className="text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <h4 className="font-medium text-sm truncate flex-1 min-w-0">{itemData.name}</h4>
              <div className="flex items-center gap-2 flex-shrink-0">
                {typeof itemData.priceDisplay === 'string' ? (
                  <span className="font-semibold text-sm">{itemData.priceDisplay}</span>
                ) : (
                  <span className="font-semibold text-sm">
                    {formatAmount({ minor: itemTotalMinor })}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(index)}
                  className="h-6 w-6 flex-shrink-0"
                >
                  <X size={12} />
                </Button>
              </div>
            </div>
            {itemType === CatalogItemType.Tariff &&
              item.usagePolicyId &&
              item.zoneId &&
              'usagePolicy' in itemData &&
              itemData.usagePolicy &&
              'zone' in itemData &&
              itemData.zone && (
                <div className="mb-1.5 flex items-center gap-2 flex-wrap">
                  <Tag className="text-xs">
                    {itemData.usagePolicy.startSchedule?.name ||
                      t('placeOrder.cart.tariffConfiguration')}{' '}
                    • {itemData.zone.name}
                  </Tag>
                  {(() => {
                    const mult = toNumberSafe(
                      (item as unknown as { purchaseMultiplier?: unknown }).purchaseMultiplier,
                      0
                    );

                    return mult > 1;
                  })() && (
                    <Tag className="text-xs">
                      {intl.formatMessage(
                        { id: 'placeOrder.cart.multiplier' },
                        {
                          multiplier: (() => {
                            const mult = toNumberSafe(
                              (item as unknown as { purchaseMultiplier?: unknown })
                                .purchaseMultiplier,
                              0
                            );

                            return mult.toString();
                          })(),
                        }
                      )}
                    </Tag>
                  )}
                  {onEditTariffConfiguration && canEditTariff && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEditTariffConfiguration(index, item.tariffId!)}
                      className="h-5 w-5 flex-shrink-0"
                      title={t('placeOrder.cart.editConfiguration')}
                    >
                      <Edit2 size={10} />
                    </Button>
                  )}
                </div>
              )}
            {itemType !== CatalogItemType.Tariff && (
              <Input
                placeholder={t('placeOrder.cart.itemCommentPlaceholder')}
                value={item.comment || ''}
                onChange={(e) => onItemCommentChange(index, e.target.value)}
                className="text-xs h-8"
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export const CartPanelView: FC<CartPanelViewProps> = ({
  form,
  loading,
  canSubmit,
  onClientChange,
  onItemCommentChange,
  onRemove,
  onClear,
  onSubmit,
  onEditTariffConfiguration,
  clientDisabled = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const [itemPricesMinor, setItemPricesMinor] = useState<Map<number, number>>(new Map());
  const handlePriceChange = useCallback((idx: number, priceMinor: number) => {
    setItemPricesMinor((prev) => {
      const next = new Map(prev);

      next.set(idx, priceMinor);

      return next;
    });
  }, []);
  const cartTotalMinor = useMemo(() => {
    return form.items.reduce((total, item, index) => {
      const itemPriceMinor = itemPricesMinor.get(index);

      if (itemPriceMinor !== undefined) {
        const quantity = toNumberSafe((item as unknown as { quantity: unknown }).quantity, 0);

        return total + itemPriceMinor * quantity;
      }

      return total;
    }, 0);
  }, [form.items, itemPricesMinor]);

  return (
    <ConfirmModal
      onConfirm={() => {
        if (loading) return;
        onClear();
      }}
      mode="confirm"
      confirmVariant="destructive"
      title={t('placeOrder.cart.clearCartConfirm.title')}
      description={t('placeOrder.cart.clearCartConfirm.description')}
    >
      {({ open }) => (
        <Card className="flex flex-col h-full">
          <CardContent className="flex-1 flex flex-col min-h-0 p-6 space-y-4">
            <div className="flex-shrink-0">
              <ClientSelect
                value={form.clientId || undefined}
                onChange={(value) => onClientChange(value as string | null)}
                placeholder={t('placeOrder.cart.clientPlaceholder')}
                disabled={clientDisabled}
                className="w-full"
                hideCreateClient={false}
                hideUnknownGuest={false}
                customLabelRender={true}
                allowClear
              />
            </div>
            <Separator />
            <div className="flex-1 overflow-y-auto min-h-0 space-y-2">
              {form.items.length === 0 ? (
                <EmptyState
                  icon={ShoppingBag}
                  title={t('placeOrder.cart.empty.title')}
                  description={t('placeOrder.cart.empty.description')}
                />
              ) : (
                form.items.map((item, index) => (
                  <CartItemView
                    key={`${item.productId || item.comboId || item.tariffId}-${index}`}
                    item={item}
                    index={index}
                    onRemove={onRemove}
                    onItemCommentChange={onItemCommentChange}
                    onEditTariffConfiguration={onEditTariffConfiguration}
                    onPriceChange={handlePriceChange}
                  />
                ))
              )}
            </div>
            <div className="flex-shrink-0 space-y-2 pt-2 border-t">
              {form.items.length > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{t('placeOrder.cart.total')}:</span>
                  <span className="font-bold text-lg">
                    {formatAmount({ minor: cartTotalMinor })}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2">
                {(form.items.length > 0 || form.clientId) && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={open}
                    disabled={loading}
                    className="h-9 w-9 flex-shrink-0"
                    title={t('placeOrder.cart.clearSelection')}
                  >
                    <RotateCcw size={16} />
                  </Button>
                )}
                <Button
                  variant="brand"
                  size="default"
                  onClick={onSubmit}
                  loading={loading}
                  disabled={!canSubmit}
                  className="flex-1"
                >
                  {t('placeOrder.cart.submit')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </ConfirmModal>
  );
};
