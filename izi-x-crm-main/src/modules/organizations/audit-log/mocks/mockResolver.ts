import { mockAuditLogs } from './mockAuditLogs';
import type { MockAuditLogFilters, MockAuditLogList } from './mockTypes';

/**
 * Mock GraphQL resolver for audit logs
 * Returns mock data from the centralized MockStore
 */
export const mockAuditLogsResolver = {
  Query: {
    auditLogs: (
      _parent: unknown,
      args: {
        filters: MockAuditLogFilters;
        limit?: number;
        offset?: number;
      }
    ) => {
      const { filters, limit = 50, offset = 0 } = args;

      // Get all audit logs from store
      let filtered = [...mockAuditLogs];

      if (filters.userNames && filters.userNames.length > 0) {
        filtered = filtered.filter((log) => log.user && filters.userNames!.includes(log.user.name));
      }

      if (filters.operationNames && filters.operationNames.length > 0) {
        filtered = filtered.filter((log) =>
          filters.operationNames!.includes(log.operationDisplayName)
        );
      }

      if (filters.clubNames && filters.clubNames.length > 0) {
        filtered = filtered.filter(
          (log) => log.clubName && filters.clubNames!.includes(log.clubName)
        );
      }

      if (filters.status && filters.status !== 'all') {
        filtered = filtered.filter((log) => log.status === filters.status);
      }

      if (filters.dateStart) {
        const start = new Date(filters.dateStart);

        filtered = filtered.filter((log) => {
          // Parse DD.MM.YYYY HH:mm:ss format
          const parts = log.createdAt.split(' ');
          const dateParts = parts[0].split('.');
          const logDate = new Date(`${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`);

          return logDate >= start;
        });
      }

      if (filters.dateEnd) {
        const end = new Date(filters.dateEnd);

        filtered = filtered.filter((log) => {
          // Parse DD.MM.YYYY HH:mm:ss format
          const parts = log.createdAt.split(' ');
          const dateParts = parts[0].split('.');
          const logDate = new Date(`${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`);

          return logDate <= end;
        });
      }

      // Apply pagination
      const totalCount = filtered.length;
      const paginated = filtered.slice(offset, offset + limit);

      const result: MockAuditLogList = {
        items: paginated,
        totalCount,
      };

      return result;
    },
  },
};
