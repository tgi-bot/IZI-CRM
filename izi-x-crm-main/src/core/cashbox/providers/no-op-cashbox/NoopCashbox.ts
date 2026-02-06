import { v4 as uuidv4 } from 'uuid';
import type { CashboxHealthResult } from '../../types';
import type { CashboxChargeInput, CashboxOperationResult, CashboxProvider } from '../types';

export class NoopCashbox implements CashboxProvider {
  public async checkHealth(): Promise<CashboxHealthResult> {
    return { ok: true, errors: [], warnings: [] };
  }

  public async charge(_input: CashboxChargeInput): Promise<CashboxOperationResult> {
    // No-op: cashbox is disabled (still allows GraphQL flows in `Cashbox` orchestration).
    return { operationId: uuidv4(), performedAt: new Date() };
  }
}
