import { useState, useEffect } from 'react';
import { mockAuditLogsResolver } from './mockResolver';
import type { MockAuditLogFilters, MockAuditLogList } from './mockTypes';

interface UseMockAuditLogsQueryParams {
  filters: MockAuditLogFilters;
  limit?: number;
  offset?: number;
}

interface UseMockAuditLogsQueryResult {
  data: {
    auditLogs: MockAuditLogList;
  } | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Mock hook that simulates Apollo Client useQuery behavior
 * Simulates loading states and potential errors
 */
export const useMockAuditLogsQuery = (
  params: UseMockAuditLogsQueryParams
): UseMockAuditLogsQueryResult => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<UseMockAuditLogsQueryResult['data']>(null);

  useEffect(() => {
    // Simulate network delay
    const delay = Math.random() * 500 + 200; // 200-700ms

    // Set loading state asynchronously to avoid cascading renders
    setTimeout(() => {
      setLoading(true);
      setError(null);
    }, 0);

    const timer = setTimeout(() => {
      // Simulate occasional errors (30% chance)
      if (Math.random() < 0.3) {
        setError(new Error('Failed to fetch audit logs'));
        setData(null);
        setLoading(false);

        return;
      }

      try {
        const result = mockAuditLogsResolver.Query.auditLogs(null, {
          filters: params.filters,
          limit: params.limit,
          offset: params.offset,
        });

        setData({
          auditLogs: result,
        });
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        setData(null);
        setLoading(false);
      }
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [params.filters, params.limit, params.offset]);

  return { data, loading, error };
};
