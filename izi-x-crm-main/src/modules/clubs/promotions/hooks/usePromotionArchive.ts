import { useMutation } from '@apollo/client/react';
import {
  DeletePromotionDocument,
  RestorePromotionDocument,
  type PromotionFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export function usePromotionArchive() {
  const [deletePromotion] = useMutation(DeletePromotionDocument, {
    refetchQueries: ['GetPromotions'],
    awaitRefetchQueries: true,
  });

  const [restorePromotion] = useMutation(RestorePromotionDocument, {
    refetchQueries: ['GetPromotions'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<PromotionFieldsFragment>({
    archive: (promotion) => deletePromotion({ variables: { id: promotion.id } }),
    restore: (promotion) => restorePromotion({ variables: { id: promotion.id } }),
  });

  const toggleArchive = (promotion: PromotionFieldsFragment) => {
    const isDeleted = promotion.deletedAt !== null && promotion.deletedAt !== undefined;

    return isDeleted ? archive.restore(promotion) : archive.archive(promotion);
  };

  return {
    toggleArchive,
    archivingPromotionId: archive.loadingItemId,
  };
}
