import { useEffect, useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetProductsDocument,
  ProductFieldsFragmentDoc,
  GetTariffsDocument,
  TariffFieldsFragmentDoc,
  GetCombosDocument,
  ComboFieldsFragmentDoc,
  PurchaseChannel,
  ScheduleFieldsFragment,
  ExpirationRuleType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';
import { CatalogItemType } from '../types';
import { buildCatalogParamsKey, buildCatalogFilters } from '../utils/catalogUtils';
import { isScheduleActive } from '../utils/scheduleUtils';
import { useCurrentClub, useCurrencyConverters } from '@/src/pages/crm/hooks';

export interface CatalogItem {
  id: string;
  type: CatalogItemType;
  name: string;
  price: number;
  priceDisplay?: string;
  stock: number | null;
  image?: string;
  categoryId?: string;
  isArchived: boolean;
  order: number;
}

const DEFAULT_LIMIT = 50;

function useCatalogProducts(clubId: string, search: string, categoryIds: string[]) {
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      buildCatalogParamsKey(clubId, search, {
        categoryIds: categoryIds.sort().join(','),
      }),
  });

  const { data, loading } = useQuery(GetProductsDocument, {
    variables: {
      filters: buildCatalogFilters(clubId, search, {
        categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
      }),
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const products =
    data?.products?.items?.map((x) => getFragmentData(ProductFieldsFragmentDoc, x)) ?? [];
  const totalCount = data?.products?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const items: CatalogItem[] = useMemo(() => {
    return products.map((product) => ({
      id: product.id,
      type: CatalogItemType.Product,
      name: product.name,
      price: toMajorNumber(product.price),
      stock: product.stock,
      image: product.image?.url,
      categoryId: product.categoryId || undefined,
      isArchived: product.deletedAt !== null && product.deletedAt !== undefined,
      order: typeof product.sortOrder === 'number' ? product.sortOrder : 0,
    }));
  }, [products, toMajorNumber]);

  return {
    items,
    loading,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}

function useCatalogTariffs(
  clubId: string,
  search: string,
  tariffGroupIds: string[],
  deviceZoneId?: string | null
) {
  const { club } = useCurrentClub();
  const currencyMultiplier = club.currencyMultiplier;
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      buildCatalogParamsKey(clubId, search, {
        tariffGroupIds: tariffGroupIds.sort().join(','),
      }),
  });

  const { data, loading } = useQuery(GetTariffsDocument, {
    variables: {
      filters: buildCatalogFilters(clubId, search, {
        tariffGroupIds: tariffGroupIds.length > 0 ? tariffGroupIds : undefined,
      }),
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const tariffs =
    data?.tariffs?.items?.map((x) => getFragmentData(TariffFieldsFragmentDoc, x)) ?? [];
  const totalCount = data?.tariffs?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const items: CatalogItem[] = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return tariffs
      .filter((tariff) => {
        if (!tariff.salesPolicies || tariff.salesPolicies.length === 0) {
          return false;
        }

        const hasActiveSalesPolicy = tariff.salesPolicies.some((policy) => {
          const hasCrmChannel =
            policy.purchaseChannels.length === 0 ||
            policy.purchaseChannels.includes(PurchaseChannel.Crm);

          if (!hasCrmChannel) {
            return false;
          }

          return isScheduleActive(policy.schedule as ScheduleFieldsFragment | null | undefined);
        });

        if (!hasActiveSalesPolicy) {
          return false;
        }

        if (deviceZoneId) {
          const hasZoneConfiguration = tariff.usagePolicies?.some((policy) =>
            policy.availableZones?.some((zone) => zone.id === deviceZoneId)
          );

          if (!hasZoneConfiguration) {
            return false;
          }
        }

        const hasExpiredFixedDate = tariff.expirationRules?.some((rule) => {
          if (rule.ruleType === ExpirationRuleType.FixedDate && rule.fixedDate) {
            const fixedDate = new Date(rule.fixedDate);
            const fixedDateStart = new Date(
              fixedDate.getFullYear(),
              fixedDate.getMonth(),
              fixedDate.getDate()
            ).getTime();

            return fixedDateStart < todayStart;
          }

          return false;
        });

        if (hasExpiredFixedDate) {
          return false;
        }

        return true;
      })
      .map((tariff) => {
        const minAmount = tariff.priceRange?.min;
        const maxAmount = tariff.priceRange?.max;
        const minMajor = minAmount ? toMajorNumber(minAmount) : 0;
        const price = minMajor;
        const priceDisplay =
          currencyMultiplier && minAmount && maxAmount
            ? minAmount.minor !== maxAmount.minor
              ? `${formatAmount(minAmount)} - ${formatAmount(maxAmount)}`
              : formatAmount(minAmount)
            : '—';

        return {
          id: tariff.id,
          type: CatalogItemType.Tariff,
          name: tariff.name,
          price,
          priceDisplay,
          stock: null,
          image: undefined,
          categoryId: tariff.tariffGroupId || undefined,
          isArchived: tariff.deletedAt !== null && tariff.deletedAt !== undefined,
          order: typeof tariff.sortOrder === 'number' ? tariff.sortOrder : 0,
        };
      });
  }, [tariffs, currencyMultiplier, formatAmount, toMajorNumber, deviceZoneId]);

  return {
    items,
    loading,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}

function useCatalogCombos(clubId: string, search: string) {
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () => buildCatalogParamsKey(clubId, search),
  });

  const { data, loading } = useQuery(GetCombosDocument, {
    variables: {
      filters: buildCatalogFilters(clubId, search),
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const combos = data?.combos?.items?.map((x) => getFragmentData(ComboFieldsFragmentDoc, x)) ?? [];
  const totalCount = data?.combos?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const items: CatalogItem[] = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    ).getTime();

    return combos
      .filter((combo) => {
        if (!combo.saleStartDate && !combo.saleEndDate) {
          return true;
        }

        if (combo.saleStartDate) {
          const startDate = new Date(combo.saleStartDate).getTime();

          if (todayEnd < startDate) {
            return false;
          }
        }

        if (combo.saleEndDate) {
          const endDate = new Date(combo.saleEndDate).getTime();
          const endDateEndOfDay = new Date(endDate);

          endDateEndOfDay.setHours(23, 59, 59, 999);
          if (todayStart > endDateEndOfDay.getTime()) {
            return false;
          }
        }

        return true;
      })
      .map((combo) => ({
        id: combo.id,
        type: CatalogItemType.Combo,
        name: combo.name,
        price: toMajorNumber(combo.price),
        stock: combo.availableStock ?? null,
        image: combo.image?.url,
        categoryId: 'combos',
        isArchived: combo.deletedAt !== null && combo.deletedAt !== undefined,
        order: typeof combo.sortOrder === 'number' ? combo.sortOrder : 0,
      }));
  }, [combos, toMajorNumber]);

  return {
    items,
    loading,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}

export interface UseCatalogItemsParams {
  clubId: string;
  productsSearch?: string;
  productsCategoryIds?: string[];
  tariffsSearch?: string;
  tariffsGroupIds?: string[];
  combosSearch?: string;
  deviceZoneId?: string | null;
}
export function useCatalogItems({
  clubId,
  productsSearch = '',
  productsCategoryIds = [],
  tariffsSearch = '',
  tariffsGroupIds = [],
  combosSearch = '',
  deviceZoneId,
}: UseCatalogItemsParams) {
  const products = useCatalogProducts(clubId, productsSearch, productsCategoryIds);
  const tariffs = useCatalogTariffs(clubId, tariffsSearch, tariffsGroupIds, deviceZoneId);
  const combos = useCatalogCombos(clubId, combosSearch);

  return {
    products,
    tariffs,
    combos,
  };
}
