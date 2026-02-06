import type {
  CreateWarehouseReceiptInput,
  CreateWarehouseWriteOffInput,
  CreateWarehouseInventoryInput,
  WarehouseItemInput,
  WarehouseInventoryItemInput,
} from '@graphql/generated/graphql';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';

export function buildPositiveItems(items: Record<string, number>): WarehouseItemInput[] {
  return Object.entries(items)
    .filter(([_, quantity]) => quantity > 0)
    .map(([productId, quantity]) => ({
      productId,
      quantity,
    }));
}

export function buildReceiptOrWriteoffInput({
  clubId,
  reason,
  items,
}: {
  clubId: string;
  reason: string;
  items: Record<string, number>;
}): CreateWarehouseReceiptInput | CreateWarehouseWriteOffInput {
  return {
    clubId,
    reason: reason.trim(),
    items: buildPositiveItems(items),
  } as CreateWarehouseReceiptInput | CreateWarehouseWriteOffInput;
}

export function buildInventoryInput({
  clubId,
  reason,
  items,
  products,
}: {
  clubId: string;
  reason: string;
  items: Record<string, number>;
  products: WarehouseProductFieldsFragment[];
}): CreateWarehouseInventoryInput {
  const itemsArray: WarehouseInventoryItemInput[] = products.map((product) => ({
    productId: product.id,
    actualQuantity: items[product.id] ?? 0,
  }));

  return {
    clubId,
    reason: reason.trim(),
    items: itemsArray,
  };
}
