import { useMutation } from '@apollo/client/react';
import {
  DeleteTariffDocument,
  RestoreTariffDocument,
  type TariffFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export function useTariffArchive() {
  const [deleteTariff] = useMutation(DeleteTariffDocument, {
    refetchQueries: ['GetTariffs'],
    awaitRefetchQueries: true,
  });

  const [restoreTariff] = useMutation(RestoreTariffDocument, {
    refetchQueries: ['GetTariffs'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<TariffFieldsFragment>({
    archive: (tariff) => deleteTariff({ variables: { id: tariff.id } }),
    restore: (tariff) => restoreTariff({ variables: { id: tariff.id } }),
  });

  const toggleArchive = (tariff: TariffFieldsFragment) => {
    const isDeleted = tariff.deletedAt !== null && tariff.deletedAt !== undefined;

    return isDeleted ? archive.restore(tariff) : archive.archive(tariff);
  };

  return {
    toggleArchive,
    archivingTariffId: archive.loadingItemId,
  };
}
