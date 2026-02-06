import { groupBy, partition } from 'lodash';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';

export interface ProductCategorySection {
  id: string;
  name: string;
  products: WarehouseProductFieldsFragment[];
}
export function groupProductsByCategoryWithUncategorized(
  products: WarehouseProductFieldsFragment[]
): ProductCategorySection[] {
  const [categorizedProducts, uncategorizedProducts] = partition(
    products,
    (product) => product.categoryId && product.category
  );

  const grouped = groupBy(categorizedProducts, 'categoryId');

  const sections: ProductCategorySection[] = Object.entries(grouped).map(
    ([categoryId, products]) => ({
      id: categoryId,
      name: products[0]!.category.name,
      products,
    })
  );

  if (uncategorizedProducts.length > 0) {
    sections.push({
      id: 'no-category',
      name: 'no-category',
      products: uncategorizedProducts,
    });
  }

  return sections;
}
