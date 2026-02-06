import { useMockAuditLogsQuery, type MockAuditLog, type MockAuditLogFilters } from '../mocks';
import { usePaginatedList } from './usePaginatedList';

const INITIAL_FILTERS: MockAuditLogFilters = {
  clubId: '', // TODO: Получить из контекста
  dateStart: undefined,
  dateEnd: undefined,
  userNames: undefined,
  operationNames: undefined,
  clubNames: undefined,
  status: undefined,
  search: undefined,
};

const isFiltersActive = (filters: MockAuditLogFilters): boolean => {
  return (
    !!filters.dateStart ||
    !!filters.dateEnd ||
    (filters.userNames && filters.userNames.length > 0) ||
    (filters.operationNames && filters.operationNames.length > 0) ||
    (filters.clubNames && filters.clubNames.length > 0) ||
    (filters.status !== undefined && filters.status !== 'all') ||
    !!filters.search
  );
};

export const useAuditLog = () => {
  return usePaginatedList<
    MockAuditLog,
    MockAuditLogFilters,
    { auditLogs: { items: MockAuditLog[]; totalCount: number } },
    { filters: MockAuditLogFilters; limit: number; offset: number }
  >({
    initialFilters: INITIAL_FILTERS,
    isFiltersActive,
    useQuery: useMockAuditLogsQuery,
    dataExtractor: {
      extractItems: (data) => data?.auditLogs?.items ?? [],
      extractTotalCount: (data) => data?.auditLogs?.totalCount ?? 0,
    },
  });
};
