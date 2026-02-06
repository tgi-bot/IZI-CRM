import { useEffect, useMemo } from 'react';
import { useListController } from '@/src/hooks';
import type { Provider } from '../types';
import { usePaymentProviders } from './usePaymentProviders';
import { useCashboxProviders } from './useCashboxProviders';

const DEFAULT_PAGE_SIZE = 20;

export function useProviderList(params: { organizationId: string }) {
  const ctrl = useListController({
    defaultPageSize: DEFAULT_PAGE_SIZE,
    makeKey: () => JSON.stringify({ organizationId: params.organizationId }),
  });

  const payment = usePaymentProviders({ organizationId: params.organizationId });
  const cashbox = useCashboxProviders({ organizationId: params.organizationId });

  const allProviders: Provider[] = useMemo(() => {
    return [...payment.providers, ...cashbox.providers];
  }, [payment.providers, cashbox.providers]);

  const providers = useMemo(() => {
    const startIndex = (ctrl.page - 1) * ctrl.pageSize;
    const endIndex = startIndex + ctrl.pageSize;

    return allProviders.slice(startIndex, endIndex);
  }, [allProviders, ctrl.page, ctrl.pageSize]);

  const totalCount = allProviders.length;
  const loading = payment.loading || cashbox.loading;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    providers,
    providersAll: allProviders,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
