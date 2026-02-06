// TODO: If/when backend is available, replace module-local mocks with real API.
import type { MockAuditLog } from './mockTypes';

export const mockAuditLogs: MockAuditLog[] = [
  {
    id: 1,
    createdAt: '01.02.2026 10:12:33',
    user: { name: 'Admin', email: 'admin@izi.app' },
    operationName: 'UpdateProduct',
    operationDisplayName: 'Обновление продукта',
    clubName: 'City Gym & Fitness',
    clubId: 'club-1',
    orgId: 'org-1',
    status: 'success',
    hasDetails: true,
    details: {
      inputParams: { productId: 'product-1' },
      outputResult: { data: { ok: true } },
    },
  },
  {
    id: 2,
    createdAt: '01.02.2026 11:05:10',
    user: { name: 'Manager', email: 'manager@izi.app' },
    operationName: 'CreatePromotion',
    operationDisplayName: 'Создание акции',
    clubName: null,
    clubId: null,
    orgId: 'org-1',
    status: 'error',
    hasDetails: true,
    details: {
      inputParams: { clubId: 'club-1' },
      outputResult: {
        errors: [{ message: 'Validation failed', path: ['createPromotion', 'input'] }],
      },
    },
  },
];
