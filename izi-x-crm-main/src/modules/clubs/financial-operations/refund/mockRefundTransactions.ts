/**
 * Тестовые транзакции для клиента +1 (202) 555-12-34.
 * Только в dev-режиме.
 */
import {
  TransactionType,
  ChargeSubject,
  TopUpSource,
  AccountType,
} from '@graphql/generated/graphql';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';

/** Цифры телефона для поиска (E.164 +12025551234) */
export const TEST_CLIENT_PHONE = '12025551234';

const AMOUNT_MINOR = 10000; // 100 в major при multiplier 100
const BASE_DATE = '2026-02-01T12:00:00.000Z';

/** Mock orderId для bar-транзакций — для отображения позиций при частичном возврате */
export const MOCK_ORDER_BAR_ID = 'mock-order-bar';

/** Mock playerComboId для combo-транзакций — для отображения позиций при частичном возврате */
export const MOCK_COMBO_ID = 'mock-combo-1';

/** Mock playerTariffId для тарифных транзакций — для отображения информации о тарифе при возврате */
export const MOCK_TARIFF_ID = 'mock-pt-tariff-1';

/** Позиции бара для тестового заказа (mock) */
export const MOCK_BAR_POSITIONS: Array<{ id: string; name: string; priceMinor: bigint; type: 'product' }> = [
  { id: 'mock-pp-bar-1', name: 'Кола 0.5л', priceMinor: 2500n, type: 'product' },
  { id: 'mock-pp-bar-2', name: 'Пицца Маргарита', priceMinor: 4500n, type: 'product' },
  { id: 'mock-pp-bar-3', name: 'Чипсы', priceMinor: 3000n, type: 'product' },
];

/** Позиции комбо для тестового набора: сначала тарифы, потом товары */
export const MOCK_COMBO_POSITIONS: Array<{ id: string; name: string; priceMinor: bigint; type: 'product' | 'tariff' }> = [
  { id: 'mock-pt-combo-1', name: 'Тариф 2 часа (комбо)', priceMinor: 10000n, type: 'tariff' },
  { id: 'mock-pp-combo-1', name: 'Кола 0.5л (комбо)', priceMinor: 0n, type: 'product' },
  { id: 'mock-pp-combo-2', name: 'Бургер (комбо)', priceMinor: 0n, type: 'product' },
];

function makePlayer(playerId: string) {
  return {
    __typename: 'Player' as const,
    id: playerId,
    name: 'Тестовый клиент',
    surname: null,
    phone: '+1 (202) 555-12-34',
    email: null,
  };
}

function makeAccount(id: string, playerId: string, type: AccountType) {
  return {
    __typename: 'Account' as const,
    id,
    type,
    playerId,
    player: makePlayer(playerId),
  };
}

export interface BuildMockTransactionsParams {
  clubId: string;
  organizationId: string;
  playerId: string;
}

/** TopUp (3) + Bar (3) + Combo (3) + Тарифы (3) + Game (6) */
export function buildMockTransactions({
  clubId,
  organizationId,
  playerId,
}: BuildMockTransactionsParams): TransactionFieldsFragment[] {
  const player = makePlayer(playerId);
  const accId = (s: string) => `mock-acc-${s}`;

  const specs: Array<{
    id: string;
    type: TransactionType;
    subject?: ChargeSubject | null;
    subjectId?: string | null;
    orderId?: string | null;
    topUpSource?: TopUpSource | null;
    externalPayment?: unknown;
  }> = [
    { id: 'mock-topup-cash-1', type: TransactionType.TopUp, topUpSource: TopUpSource.Cash },
    { id: 'mock-topup-card-1', type: TransactionType.TopUp, topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-topup-app-1', type: TransactionType.TopUp, topUpSource: TopUpSource.Acquiring },
    { id: 'mock-bar-cash-1', type: TransactionType.Charge, subject: ChargeSubject.Bar, orderId: MOCK_ORDER_BAR_ID, topUpSource: TopUpSource.Cash },
    { id: 'mock-bar-card-1', type: TransactionType.Charge, subject: ChargeSubject.Bar, orderId: MOCK_ORDER_BAR_ID, topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-bar-app-1', type: TransactionType.Charge, subject: ChargeSubject.Bar, orderId: MOCK_ORDER_BAR_ID, topUpSource: TopUpSource.Acquiring },
    { id: 'mock-combo-cash-1', type: TransactionType.Charge, subject: ChargeSubject.Combo, subjectId: MOCK_COMBO_ID, orderId: 'mock-order-combo', topUpSource: TopUpSource.Cash },
    { id: 'mock-combo-card-1', type: TransactionType.Charge, subject: ChargeSubject.Combo, subjectId: MOCK_COMBO_ID, orderId: 'mock-order-combo', topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-combo-app-1', type: TransactionType.Charge, subject: ChargeSubject.Combo, subjectId: MOCK_COMBO_ID, orderId: 'mock-order-combo', topUpSource: TopUpSource.Acquiring },
    { id: 'mock-tariff-cash-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, orderId: 'mock-order-tariff', topUpSource: TopUpSource.Cash },
    { id: 'mock-tariff-card-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, orderId: 'mock-order-tariff', topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-tariff-app-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, orderId: 'mock-order-tariff', topUpSource: TopUpSource.Acquiring },
    { id: 'mock-game-cash-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.Cash },
    { id: 'mock-game-card-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-game-app-1', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.Acquiring },
    { id: 'mock-game-cash-2', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.Cash },
    { id: 'mock-game-card-2', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.PosTerminal },
    { id: 'mock-game-app-2', type: TransactionType.Charge, subject: ChargeSubject.Game, subjectId: MOCK_TARIFF_ID, topUpSource: TopUpSource.Acquiring },
  ];

  return specs.map((spec, i) => {
    const createdAt = new Date(BASE_DATE);
    createdAt.setMinutes(createdAt.getMinutes() + i);
    const tx: TransactionFieldsFragment = {
      __typename: 'Transaction',
      id: spec.id,
      createdAt: createdAt.toISOString(),
      type: spec.type,
      subject: spec.subject ?? null,
      subjectId: spec.subjectId ?? null,
      tagIds: [],
      tags: [],
      orderId: spec.orderId ?? null,
      reason: null,
      relatedTransactionId: null,
      amount: { minor: BigInt(AMOUNT_MINOR) },
      club: { id: clubId, organizationId },
      creditAccount: makeAccount(accId(`${spec.id}-cr`), playerId, AccountType.Gaming),
      debitAccount: makeAccount(accId(`${spec.id}-dr`), playerId, AccountType.Gaming),
      order: null,
      relatedTransaction: null,
      topUpSource: spec.topUpSource ?? null,
      externalPayment: spec.externalPayment ?? null,
    };
    return tx;
  });
}

export function isMockTransactionId(id: string): boolean {
  return id.startsWith('mock-');
}
