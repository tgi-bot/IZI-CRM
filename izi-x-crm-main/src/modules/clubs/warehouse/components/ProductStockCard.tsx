import React from 'react';
import type { FC } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';
import { Card, CardContent, NumberInput } from '@/src/components';

interface ProductStockCardProps {
  product: WarehouseProductFieldsFragment;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export const ProductStockCard: FC<ProductStockCardProps> = ({
  product,
  value,
  onChange,
  min = 0,
  max,
  disabled = false,
}) => {
  const intl = useIntl();
  const imageUrl = product.image?.url;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 truncate min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-muted">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <ImageIcon size={16} className="text-muted-foreground" />
              )}
            </div>
            <div className="truncate min-w-0">
              <p className="font-semibold text-sm text-foreground truncate">{product.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {intl.formatMessage({ id: 'warehouse.products.stock.label' })}{' '}
                <span className="font-medium text-foreground">{product.stock}</span>
              </p>
            </div>
          </div>
          <NumberInput
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            disabled={disabled}
            style={{ width: 130 }}
          />
        </div>
      </CardContent>
    </Card>
  );
};
