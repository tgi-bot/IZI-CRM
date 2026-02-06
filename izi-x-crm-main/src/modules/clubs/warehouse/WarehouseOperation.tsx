import React from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useWarehouseProducts } from './hooks/useWarehouseProducts';
import { useWarehouseOperation } from './hooks/useWarehouseOperation';
import { WarehouseOperationContent } from './components/WarehouseOperationContent';
import { WarehouseProductFilters } from './components/WarehouseProductFilters';
import { useWarehouseOperationDefinition } from './config/warehouseOperationDefinitions';
import type { WarehouseOperationType } from '@graphql/generated/graphql';

export interface WarehouseOperationProps {
  operationType: WarehouseOperationType;
}
export const WarehouseOperation: FC<WarehouseOperationProps> = ({ operationType }) => {
  const { clubId } = useCurrentClub();
  const config = useWarehouseOperationDefinition(operationType);

  const useProducts = useWarehouseProducts({
    clubId,
    hasFilters: config.hasFilters,
  });

  const useOperation = useWarehouseOperation({
    clubId,
    operationType,
    products: useProducts.products,
  });

  const filterBarContent = config.hasFilters ? (
    <WarehouseProductFilters clubId={clubId} filters={useProducts.filters} />
  ) : undefined;

  return (
    <PageContent filters={filterBarContent} scrollable={false}>
      <WarehouseOperationContent {...useProducts} {...useOperation} config={config} />
    </PageContent>
  );
};
