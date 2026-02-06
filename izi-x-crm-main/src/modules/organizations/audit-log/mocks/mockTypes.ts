/**
 * Mock types based on mock GraphQL schema
 * Used for development when real API is not available
 */

export type AuditLogStatus = 'success' | 'error';
export interface MockAuditLog {
  id: number;
  createdAt: string; // ISO DateTime string
  user: {
    name: string;
    email: string;
  } | null;
  operationName: string;
  operationDisplayName: string;
  clubName: string | null;
  clubId: string | null; // Optional - operation may be associated with a specific club
  orgId: string; // Required - operation is always associated with an organization
  status: AuditLogStatus;
  hasDetails: boolean;
  details?: {
    inputParams: Record<string, unknown> | null;
    outputResult: {
      data?: unknown;
      errors?: Array<{
        message: string;
        path?: string[];
      }>;
    } | null;
  };
}
export interface MockAuditLogList {
  items: MockAuditLog[];
  totalCount: number;
}
export type MockAuditLogFilters = {
  clubId: string;
  dateStart?: string;
  dateEnd?: string;
  userNames?: string[];
  operationNames?: string[];
  clubNames?: string[];
  status?: AuditLogStatus | 'all';
  search?: string;
};
