import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { Package } from 'lucide-react';
import type { ProductFieldsFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

interface ProductListItemProps {
  product: ProductFieldsFragment;
  title?: string;
}

export const ProductListItem: FC<ProductListItemProps> = ({ product, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PRODUCT,
  });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const handleClick = () => {
    openEntity({ id: product.id });
  };

  const price = product.price;
  const formattedPrice = formatAmount(price);

  return (
    <EntityListItem
      title={title}
      icon={title ? Package : undefined}
      primaryText={product.name}
      rightContent={<div className="font-semibold text-sm">{formattedPrice}</div>}
      onClick={handleClick}
    />
  );
};
