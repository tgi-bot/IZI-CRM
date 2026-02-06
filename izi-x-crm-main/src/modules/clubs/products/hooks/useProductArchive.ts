import { useMutation } from '@apollo/client/react';
import {
  DeleteProductDocument,
  RestoreProductDocument,
  type ProductFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export function useProductArchive() {
  const [deleteProduct] = useMutation(DeleteProductDocument, {
    refetchQueries: ['GetProducts'],
    awaitRefetchQueries: true,
  });

  const [restoreProduct] = useMutation(RestoreProductDocument, {
    refetchQueries: ['GetProducts'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<ProductFieldsFragment>({
    archive: (product) => deleteProduct({ variables: { id: product.id } }),
    restore: (product) => restoreProduct({ variables: { id: product.id } }),
  });

  const toggleArchive = (product: ProductFieldsFragment) => {
    const isDeleted = product.deletedAt !== null && product.deletedAt !== undefined;

    return isDeleted ? archive.restore(product) : archive.archive(product);
  };

  return {
    toggleArchive,
    archivingProductId: archive.loadingItemId,
  };
}
