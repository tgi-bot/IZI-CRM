import { useMemo } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useProductList } from '@/src/modules/clubs/products/hooks/useProductList';
import { useProductCategoryList } from '@/src/modules/clubs/products-categories/hooks/useProductCategoryList';

export function useProducts() {
  const { clubId } = useCurrentClub();
  const { products } = useProductList({ clubId });
  const { categories } = useProductCategoryList({ clubId, isDeleted: false });

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => a.sortOrder.localeCompare(b.sortOrder));
  }, [categories]);

  return {
    products,
    categories,
    sortedCategories,
  };
}
