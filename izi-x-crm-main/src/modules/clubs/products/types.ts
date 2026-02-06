import type { ProductFieldsFragment, PurchaseChannel } from '@graphql/generated/graphql';

export interface ProductFilters {
  search: string;
  categoryIds: string[];
  showLowStockOnly: boolean;
  inventoryView: 'active' | 'archive';
  channels: PurchaseChannel[];
}
export type { ProductFieldsFragment };
