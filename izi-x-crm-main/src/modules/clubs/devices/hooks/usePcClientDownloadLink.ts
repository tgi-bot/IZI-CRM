import { useQuery } from '@apollo/client/react';
import {
  PcClientDownloadLinkDocument,
  type PcClientDownloadLinkQuery,
} from '@graphql/generated/graphql';

export function usePcClientDownloadLink(): string | null {
  const { data } = useQuery<PcClientDownloadLinkQuery>(PcClientDownloadLinkDocument, {
    fetchPolicy: 'cache-first',
  });

  return data?.pcClientDownloadLink?.url ?? null;
}
