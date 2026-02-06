import { PurchaseChannel } from '@graphql/generated/graphql';

export function buildCatalogParamsKey(
  clubId: string,
  search: string,
  additionalParams?: Record<string, unknown>
): string {
  const params: Record<string, unknown> = {
    clubId,
    search: search.trim(),
    ...additionalParams,
  };

  return JSON.stringify(params);
}

export function buildCatalogFilters(
  clubId: string,
  search: string,
  additionalFilters?: Record<string, unknown>
): {
  clubId: string;
  isDeleted: boolean;
  search?: string;
  channel?: PurchaseChannel[];
  [key: string]: unknown;
} {
  return {
    clubId,
    isDeleted: false,
    search: search.trim().length >= 2 ? search.trim() : undefined,
    channel: [PurchaseChannel.Crm],
    ...additionalFilters,
  };
}
