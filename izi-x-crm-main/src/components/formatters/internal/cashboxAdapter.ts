import type { IntlShape } from 'react-intl';
import { CashboxAdapter } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const CASHBOX_ADAPTER_LABEL_IDS: Record<CashboxAdapter, MessageKey> = {
  [CashboxAdapter.Printer]: 'cashboxAdapter.printer',
  [CashboxAdapter.Kkm]: 'cashboxAdapter.kkm',
} satisfies Record<CashboxAdapter, MessageKey>;
export function getCashboxAdapterMessageKey(adapter: CashboxAdapter): MessageKey {
  return mapEnumStrict(CASHBOX_ADAPTER_LABEL_IDS, adapter);
}

export function formatCashboxAdapterLabel(intl: IntlShape, adapter: CashboxAdapter): string {
  const id = getCashboxAdapterMessageKey(adapter);

  return intl.formatMessage({ id });
}
