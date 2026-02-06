import { useMutation } from '@apollo/client/react';
import {
  DeleteComboDocument,
  RestoreComboDocument,
  type ComboFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export function useComboArchive() {
  const [deleteCombo] = useMutation(DeleteComboDocument, {
    refetchQueries: ['GetCombos'],
    awaitRefetchQueries: true,
  });

  const [restoreCombo] = useMutation(RestoreComboDocument, {
    refetchQueries: ['GetCombos'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<ComboFieldsFragment>({
    archive: (combo) => deleteCombo({ variables: { id: combo.id } }),
    restore: (combo) => restoreCombo({ variables: { id: combo.id } }),
  });

  const toggleArchive = (combo: ComboFieldsFragment) => {
    const isDeleted = combo.deletedAt !== null && combo.deletedAt !== undefined;

    return isDeleted ? archive.restore(combo) : archive.archive(combo);
  };

  return {
    toggleArchive,
    archivingComboId: archive.loadingItemId,
  };
}
