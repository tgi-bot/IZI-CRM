import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Card, CardContent, Button } from '@/src/components';
import { Tag, Tooltip } from 'antd';
import type { CatalogItem } from '../hooks/useCatalogItems';
import { Media } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { CatalogItemType } from '../types';
import logoSvg from '@/src/assets/icons/logo-short.svg';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

interface CatalogItemCardViewProps {
  item: CatalogItem;
  quantity?: number;
  onAdd: () => void;
}

export const CatalogItemCardView: FC<CatalogItemCardViewProps> = ({
  item,
  quantity = 0,
  onAdd,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const isOutOfStock = item.stock !== null && item.stock === 0;
  const isUnavailable = isOutOfStock || item.isArchived;

  const handleClick = () => {
    if (!isUnavailable) {
      onAdd();
    }
  };

  const getUnavailableTooltip = () => {
    if (item.isArchived) {
      return t('placeOrder.catalog.archivedTooltip');
    }

    if (isOutOfStock) {
      if (item.type === CatalogItemType.Combo) {
        return t('placeOrder.catalog.outOfStockTooltipCombo');
      }

      return t('placeOrder.catalog.outOfStockTooltip');
    }

    return null;
  };

  const getTypeBadge = () => {
    if (item.type === CatalogItemType.Product)
      return (
        <Tag variant="outlined" className="text-xs">
          {t('placeOrder.catalog.badges.product')}
        </Tag>
      );
    if (item.type === CatalogItemType.Combo)
      return (
        <Tag variant="outlined" className="text-xs">
          {t('placeOrder.catalog.badges.combo')}
        </Tag>
      );
    if (item.type === CatalogItemType.Tariff)
      return (
        <Tag variant="outlined" className="text-xs">
          {t('placeOrder.catalog.badges.tariff')}
        </Tag>
      );

    return null;
  };

  const cardContent = (
    <Card
      className={`group transition-all relative ${
        isUnavailable
          ? 'opacity-50 grayscale cursor-not-allowed'
          : 'cursor-pointer hover:shadow-md hover:border-primary/50'
      }`}
      onClick={handleClick}
    >
      <CardContent className="p-2">
        <div className="flex flex-col gap-1.5">
          <div className="relative aspect-square rounded-md overflow-hidden">
            {item.image ? (
              <Media
                src={item.image}
                alt={item.name}
                className={`w-full h-full object-cover transition-transform ${
                  isUnavailable ? '' : 'group-hover:scale-105'
                }`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted">
                <img src={logoSvg} alt="IZI" className="w-12 h-12 object-contain opacity-60" />
              </div>
            )}
            {item.stock !== null && item.stock > 0 && item.stock < 10 && (
              <div className="absolute top-2 right-2">
                <Tag variant="outlined" className="bg-background/90">
                  {item.stock} шт
                </Tag>
              </div>
            )}
            {getTypeBadge() && <div className="absolute top-2 left-2 z-10">{getTypeBadge()}</div>}
            {quantity > 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center font-semibold text-lg">
                  {quantity}
                </div>
              </div>
            )}
            {!isUnavailable && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100 z-30">
                <Button
                  size="icon"
                  variant="default"
                  className="h-8 w-8 rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdd();
                  }}
                >
                  <Plus size={14} />
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-0.5">
            <h4
              className={`font-medium text-xs line-clamp-2 min-h-[2rem] ${
                isUnavailable ? 'text-muted-foreground' : ''
              }`}
            >
              {item.name}
            </h4>
            <div className="flex items-center justify-between">
              <span
                className={`font-semibold text-base ${isUnavailable ? 'text-muted-foreground' : ''}`}
              >
                {item.priceDisplay || formatAmount(item.price || 0)}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const tooltipTitle = getUnavailableTooltip();

  if (tooltipTitle) {
    return <Tooltip title={tooltipTitle}>{cardContent}</Tooltip>;
  }

  return cardContent;
};
