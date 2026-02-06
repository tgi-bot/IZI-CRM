import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

export type ValidationErrorDescriptor = {
  id: MessageKey;
  values?: Record<string, string | number>;
};
export function validateHasAnyPositiveItem(items: Record<string, number>): boolean {
  return Object.values(items).some((quantity) => quantity > 0);
}

export function validateInsufficientStock(
  items: Record<string, number>,
  products: WarehouseProductFieldsFragment[]
): ValidationErrorDescriptor | null {
  const productsMap = new Map<string, WarehouseProductFieldsFragment>();

  for (const product of products) {
    productsMap.set(product.id, product);
  }

  for (const [productId, quantity] of Object.entries(items)) {
    if (quantity > 0) {
      const product = productsMap.get(productId);

      if (product && quantity > product.stock) {
        return {
          id: 'warehouse.writeoff.errors.insufficientStock',
          values: { productName: product.name, stock: product.stock },
        };
      }
    }
  }

  return null;
}

export function validateAllItemsSpecified(
  items: Record<string, number>,
  products: WarehouseProductFieldsFragment[]
): ValidationErrorDescriptor | null {
  for (const product of products) {
    if (items[product.id] === undefined || items[product.id] === null) {
      return {
        id: 'warehouse.inventory.errors.allItemsRequired',
        values: { productName: product.name },
      };
    }
  }

  return null;
}
