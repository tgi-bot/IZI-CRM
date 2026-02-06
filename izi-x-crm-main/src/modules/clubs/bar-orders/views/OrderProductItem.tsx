import React from 'react';
import type { FC, MouseEvent } from 'react';
import { useIntl } from 'react-intl';
import type { BarOrderPlayerProductFieldsFragment } from '@graphql/generated/graphql';
import { BarOrderProductFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { Button, FormattedDateTime } from '@/src/components';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

interface OrderProductItemProps {
  product: BarOrderPlayerProductFieldsFragment;
  onProductClick: (productId: string) => void;
  onDeliver: (productId: string, e: MouseEvent) => void;
  onRevert: (productId: string, e: MouseEvent) => void;
  onMarkPrepared?: (productId: string, e: MouseEvent) => void;
  onRevertPrepared?: (productId: string, e: MouseEvent) => void;
}

export const OrderProductItem: FC<OrderProductItemProps> = ({
  product,
  onProductClick,
  onDeliver,
  onRevert,
  onMarkPrepared,
  onRevertPrepared,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatMoney = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const productData = product.product
    ? getFragmentData(BarOrderProductFieldsFragmentDoc, product.product)
    : null;

  const isDelivered = product.deliveredAt !== null && product.deliveredAt !== undefined;
  const isPrepared = product.preparedAt !== null && product.preparedAt !== undefined;

  return (
    <div
      className="p-3 rounded-lg border bg-muted/30 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors"
      onClick={() => onProductClick(product.id)}
    >
      <div className="flex-1">
        <div className="font-medium">
          {productData?.name || `${t('common.entityTitles.product')} #${product.id.slice(-6)}`}
        </div>
        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
          {product.deliveredAt && (
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {t('formatters.playerProductOrderStatus.delivered')}:{' '}
              <FormattedDateTime value={product.deliveredAt} />
            </span>
          )}
        </div>
      </div>
      <div className="text-right flex items-center gap-3">
        <div>
          {productData?.price !== undefined && (
            <div className="font-semibold">{formatMoney(productData.price)}</div>
          )}
          <div className="mt-1">
            {isDelivered ? (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => onRevert(product.id, e)}
                className="h-7 px-2 text-xs"
                title={t('barOrders.actions.revert')}
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                {t('formatters.playerProductOrderStatus.delivered')}
              </Button>
            ) : isPrepared ? (
              <div className="flex gap-1">
                {onRevertPrepared && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => onRevertPrepared(product.id, e)}
                    className="h-7 px-2 text-xs"
                    title={t('barOrders.actions.revertPrepared')}
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                  </Button>
                )}
                <Button
                  variant="default"
                  size="sm"
                  onClick={(e) => onDeliver(product.id, e)}
                  className="h-7 px-3 text-xs"
                >
                  {t('barOrders.actions.deliver')}
                </Button>
              </div>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={(e) => {
                  if (onMarkPrepared) {
                    onMarkPrepared(product.id, e);
                  } else {
                    onDeliver(product.id, e);
                  }
                }}
                className="h-7 px-3 text-xs"
              >
                {onMarkPrepared
                  ? t('barOrders.actions.markPrepared')
                  : t('barOrders.actions.deliver')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
