import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Checkbox, Input } from 'antd';
import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  GetClubTransactionsDocument,
  GetTransactionDocument,
  GetOrderDocument,
  GetPlayerComboDocument,
  GetPlayerTariffDocument,
  TransactionFieldsFragmentDoc,
  PlayerTariffFieldsFragmentDoc,
  TransactionType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { Clock, RotateCcw } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldLabel,
  FieldError,
  FieldSet,
  ClientSelect,
  LazyLoadSelect,
  UNKNOWN_GUEST_VALUE,
  NumberInput,
  Select,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters, useCurrentClub } from '@/src/pages/crm/hooks';
import { getPaymentTypeKind } from '@/src/modules/clubs/transactions/utils/getPaymentTypeKind';
import { useRequireShiftOpen } from '@/src/modules/clubs/shifts/hooks/useRequireShiftOpen';
import {
  getRefundableOperationType,
  REFUND_CHANNEL_RULES,
  type RefundPaymentChannel,
} from '../refund';
import {
  buildMockTransactions,
  isMockTransactionId,
  MOCK_BAR_POSITIONS,
  MOCK_COMBO_ID,
  MOCK_COMBO_POSITIONS,
  MOCK_ORDER_BAR_ID,
  MOCK_TARIFF_ID,
} from '../refund/mockRefundTransactions';
import { useTestPlayerId } from '../refund/useTestPlayerId';
import { useTransactionTagsLazyLoad } from '@/src/modules/clubs/transactions/hooks/useTransactionTagsLazyLoad';

export interface RefundModalSubmitData {
  playerId: string;
  transactionId: string;
  refundChannel: RefundPaymentChannel;
  amountMajor?: number;
  reason?: string;
  /** Теги транзакции (как в других модалках фин. операций) */
  tagIds?: string[];
  /** IDs позиций (PlayerProduct/PlayerTariff) для частичного возврата bar/combo */
  selectedPositionIds?: string[];
  /** Для барных позиций-товаров: действие по складу — return, write_off_defect, leave_as_sold */
  positionWarehouseActions?: Record<string, 'return' | 'write_off_defect' | 'leave_as_sold'>;
}

export interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: RefundModalSubmitData) => void | Promise<void>;
  isLoading?: boolean;
}

const REFUND_CHANNELS: RefundPaymentChannel[] = ['cash', 'card', 'app'];

export type PositionWarehouseAction = 'return' | 'write_off_defect' | 'leave_as_sold';

const WAREHOUSE_ACTION_OPTIONS: { value: PositionWarehouseAction; labelKey: MessageKey }[] = [
  { value: 'return', labelKey: 'refund.spec.warehouseAction.returnToWarehouse' as MessageKey },
  { value: 'write_off_defect', labelKey: 'refund.spec.warehouseAction.writeOffAsDefect' as MessageKey },
  { value: 'leave_as_sold', labelKey: 'refund.spec.warehouseAction.leaveAsSold' as MessageKey },
];

export type RefundPositionItem = {
  id: string;
  name: string;
  priceMinor: bigint;
  type: 'product' | 'tariff';
  quantity?: number;
  allIds?: string[];
};

/** Порядок: дата → тип транзакции → тип платежа → сумма */
function buildRefundableTransactionLabel(
  dateTime: string,
  operationLabel: string,
  paymentLabel: string,
  formattedAmount: string
): string {
  return `${dateTime} • ${operationLabel} • ${paymentLabel} • ${formattedAmount}`;
}

export function RefundModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
}: RefundModalProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const apolloClient = useApolloClient();
  const { convertMinorToMajor, formatMajor } = useCurrencyConverters();
  const { clubId, club } = useCurrentClub();
  const { requireShiftOpen } = useRequireShiftOpen();
  const testPlayerId = useTestPlayerId(clubId ?? undefined);

  const [playerId, setPlayerId] = useState<string>('');
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState<string>('');
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [refundChannel, setRefundChannel] = useState<RefundPaymentChannel>('cash');
  const [refundAmount, setRefundAmount] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [selectedTransactionAmount, setSelectedTransactionAmount] = useState<number | undefined>();
  const [refundedAmountMajor, setRefundedAmountMajor] = useState<number>(0);
  const [selectedOpType, setSelectedOpType] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [refundPositions, setRefundPositions] = useState<RefundPositionItem[]>([]);
  const [selectedPositionIds, setSelectedPositionIds] = useState<Set<string>>(new Set());
  /** Для барных товаров: действие по складу при возврате */
  const [positionWarehouseActions, setPositionWarehouseActions] = useState<Record<string, PositionWarehouseAction>>({});
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);

  const { loadTagsPage, loadTagOne } = useTransactionTagsLazyLoad();

  const { data: playerTariffData } = useQuery(GetPlayerTariffDocument, {
    variables: { id: selectedSubjectId ?? '' },
    skip:
      !selectedSubjectId ||
      selectedOpType !== 'tariff' ||
      selectedSubjectId === MOCK_TARIFF_ID,
  });
  const selectedTariff = playerTariffData?.playerTariff
    ? getFragmentData(PlayerTariffFieldsFragmentDoc, playerTariffData.playerTariff)
    : null;
  const isMockTariff = selectedOpType === 'tariff' && selectedSubjectId === MOCK_TARIFF_ID;

  useEffect(() => {
    if (!isOpen) {
      setPlayerId('');
      setPlayerError(null);
      setTransactionId('');
      setTransactionError(null);
      setRefundChannel('cash');
      setRefundAmount('');
      setReason('');
      setTagIds([]);
      setSelectedTransactionAmount(undefined);
      setRefundedAmountMajor(0);
      setSelectedOpType(null);
      setSelectedOrderId(null);
      setSelectedSubjectId(null);
      setRefundPositions([]);
      setSelectedPositionIds(new Set());
      setPositionWarehouseActions({});
      setReasonError(null);
      setAmountError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setTransactionId('');
    setTransactionError(null);
    setRefundAmount('');
    setReason('');
    setTagIds([]);
    setSelectedTransactionAmount(undefined);
    setRefundedAmountMajor(0);
    setSelectedOpType(null);
    setSelectedOrderId(null);
    setSelectedSubjectId(null);
    setRefundPositions([]);
    setSelectedPositionIds(new Set());
    setPositionWarehouseActions({});
    setReasonError(null);
    setAmountError(null);
  }, [playerId]);

  // Если транзакция была частично возвращена — считаем остаток для возврата
  useEffect(() => {
    if (!transactionId || !playerId || !clubId) {
      setRefundedAmountMajor(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      const playerFilter =
        playerId === UNKNOWN_GUEST_VALUE
          ? { hasPhone: false }
          : { playerIds: [playerId] };
      const { data } = await apolloClient.query({
        query: GetClubTransactionsDocument,
        variables: {
          filters: {
            clubId,
            players: playerFilter,
            type: TransactionType.Refund,
          },
          limit: 200,
          offset: 0,
        },
        fetchPolicy: 'network-only',
      });
      if (cancelled) return;
      const items = data?.transactions?.items ?? [];
      const refundsOfThisTx = items.filter(
        (item: { relatedTransactionId?: string | null }) =>
          item?.relatedTransactionId === transactionId
      );
      let sumMinor = 0n;
      for (const tx of refundsOfThisTx) {
        const frag = getFragmentData(TransactionFieldsFragmentDoc, tx);
        if (frag?.amount?.minor != null) {
          sumMinor += BigInt(frag.amount.minor);
        }
      }
      setRefundedAmountMajor(convertMinorToMajor({ minor: sumMinor }));
    })();
    return () => {
      cancelled = true;
    };
  }, [apolloClient, clubId, convertMinorToMajor, playerId, transactionId]);

  // Загрузка позиций (товары, тарифы) для bar/combo при частичном возврате
  useEffect(() => {
    if (!transactionId || !clubId) {
      setRefundPositions([]);
      setSelectedPositionIds(new Set());
      setPositionWarehouseActions({});
      return;
    }
    if (selectedOpType !== 'bar' && selectedOpType !== 'combo') {
      setRefundPositions([]);
      setSelectedPositionIds(new Set());
      setPositionWarehouseActions({});
      return;
    }
    // Моковые позиции для тестовых bar/combo транзакций
    if (import.meta.env.DEV && isMockTransactionId(transactionId)) {
      if (selectedOpType === 'bar' && selectedOrderId === MOCK_ORDER_BAR_ID) {
        setRefundPositions(MOCK_BAR_POSITIONS);
        const barIds = MOCK_BAR_POSITIONS.flatMap((p) => p.id);
        setSelectedPositionIds(barIds.length === 1 ? new Set(barIds) : new Set());
        setPositionWarehouseActions(
          Object.fromEntries(MOCK_BAR_POSITIONS.map((p) => [p.id, 'return' as PositionWarehouseAction]))
        );
        return;
      }
      if (selectedOpType === 'combo' && selectedSubjectId === MOCK_COMBO_ID) {
        setRefundPositions(MOCK_COMBO_POSITIONS);
        setSelectedPositionIds(new Set());
        setPositionWarehouseActions(
          Object.fromEntries(
            MOCK_COMBO_POSITIONS.filter((p) => p.type === 'product').map((p) => [p.id, 'return' as PositionWarehouseAction])
          )
        );
        return;
      }
    }
    let cancelled = false;
    void (async () => {
      try {
        if (selectedOpType === 'bar' && selectedOrderId) {
          const { data } = await apolloClient.query({
            query: GetOrderDocument,
            variables: { id: selectedOrderId },
          });
          if (cancelled) return;
          const order = data?.order;
          if (!order?.playerProducts) {
            setRefundPositions([]);
            return;
          }
          const barProducts = order.playerProducts.filter(
            (pp: { playerComboId?: string | null }) => !pp.playerComboId
          );
          const byProductId = new Map<
            string,
            { name: string; priceMinor: bigint; ids: string[] }
          >();
          for (const pp of barProducts as Array<{ id: string; name: string; price: { minor: unknown }; productId: string }>) {
            const key = pp.productId;
            const priceMinor = BigInt(pp.price?.minor ?? 0);
            if (!byProductId.has(key)) {
              byProductId.set(key, { name: pp.name, priceMinor, ids: [] });
            }
            byProductId.get(key)!.ids.push(pp.id);
          }
          const positions: RefundPositionItem[] = Array.from(byProductId.values()).map((g) => ({
            id: g.ids[0],
            name: g.name,
            priceMinor: g.priceMinor,
            type: 'product' as const,
            quantity: g.ids.length,
            allIds: g.ids,
          }));
          setRefundPositions(positions);
          const allBarIds = positions.flatMap((p) => p.allIds ?? [p.id]);
          setSelectedPositionIds(positions.length === 1 ? new Set(allBarIds) : new Set());
          const initialActions: Record<string, PositionWarehouseAction> = {};
          for (const p of positions) {
            for (const id of p.allIds ?? [p.id]) {
              initialActions[id] = 'return';
            }
          }
          setPositionWarehouseActions(initialActions);
        } else if (selectedOpType === 'combo' && selectedSubjectId) {
          const { data } = await apolloClient.query({
            query: GetPlayerComboDocument,
            variables: { id: selectedSubjectId },
          });
          if (cancelled) return;
          const combo = data?.playerCombo;
          if (!combo) {
            setRefundPositions([]);
            return;
          }
          const positions: Array<{ id: string; name: string; priceMinor: bigint; type: 'product' | 'tariff' }> = [];
          for (const pt of combo.playerTariffs ?? []) {
            positions.push({
              id: pt.id,
              name: pt.name,
              priceMinor: BigInt(pt.price?.minor ?? 0),
              type: 'tariff',
            });
          }
          for (const pp of combo.playerProducts ?? []) {
            positions.push({
              id: pp.id,
              name: pp.name,
              priceMinor: BigInt(pp.price?.minor ?? 0),
              type: 'product',
            });
          }
          setRefundPositions(positions);
          setSelectedPositionIds(new Set());
          setPositionWarehouseActions(
            Object.fromEntries(
              positions.filter((p) => p.type === 'product').map((p) => [p.id, 'return' as PositionWarehouseAction])
            )
          );
        } else {
          setRefundPositions([]);
        }
      } catch {
        if (!cancelled) setRefundPositions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    apolloClient,
    transactionId,
    clubId,
    selectedOpType,
    selectedOrderId,
    selectedSubjectId,
  ]);

  const togglePositionSelection = useCallback((pos: RefundPositionItem) => {
    const ids = pos.allIds ?? [pos.id];
    setSelectedPositionIds((prev) => {
      const next = new Set(prev);
      const allSelected = ids.every((id) => next.has(id));
      if (allSelected) for (const id of ids) next.delete(id);
      else for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const selectAllPositions = useCallback(() => {
    const allIds = new Set<string>();
    for (const pos of refundPositions) {
      for (const id of pos.allIds ?? [pos.id]) allIds.add(id);
    }
    setSelectedPositionIds(allIds);
  }, [refundPositions]);

  const deselectAllPositions = useCallback(() => {
    setSelectedPositionIds(new Set());
  }, []);

  // При снятии галочек у позиций — убираем действие для них (выбор отменяется)
  useEffect(() => {
    setPositionWarehouseActions((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of Object.keys(next)) {
        if (!selectedPositionIds.has(id)) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [selectedPositionIds]);

  const applyActionToAllPositions = useCallback((action: PositionWarehouseAction) => {
    setPositionWarehouseActions((prev) => {
      const next = { ...prev };
      selectedPositionIds.forEach((id) => {
        next[id] = action;
      });
      return next;
    });
  }, [selectedPositionIds]);

  const setPositionWarehouseAction = useCallback((positionId: string, action: PositionWarehouseAction) => {
    setPositionWarehouseActions((prev) => ({ ...prev, [positionId]: action }));
  }, []);

  const selectedPositionsSumMajor = (() => {
    if (selectedPositionIds.size === 0) return undefined;
    let sumMinor = 0n;
    for (const pos of refundPositions) {
      const ids = pos.allIds ?? [pos.id];
      const selectedCount = ids.filter((id) => selectedPositionIds.has(id)).length;
      sumMinor += pos.priceMinor * BigInt(selectedCount);
    }
    return convertMinorToMajor({ minor: sumMinor });
  })();

  const loadTransactionsPageImpl = useCallback(
    async ({ offset, search: _search }: { offset: number; search?: string }) => {
      if (!playerId || !clubId) {
        return { items: [], hasMore: false };
      }

      const playerFilter =
        playerId === UNKNOWN_GUEST_VALUE
          ? { hasPhone: false }
          : { playerIds: [playerId] };

      const [topUpRes, chargeRes] = await Promise.all([
        apolloClient.query({
          query: GetClubTransactionsDocument,
          variables: {
            filters: {
              clubId,
              players: playerFilter,
              type: TransactionType.TopUp,
              withoutRefunded: true,
            },
            limit: 50,
            offset: 0,
          },
          fetchPolicy: 'network-only',
        }),
        apolloClient.query({
          query: GetClubTransactionsDocument,
          variables: {
            filters: {
              clubId,
              players: playerFilter,
              type: TransactionType.Charge,
              withoutRefunded: true,
            },
            limit: 100,
            offset: 0,
          },
          fetchPolicy: 'network-only',
        }),
      ]);

      const topUpItems = (topUpRes.data?.transactions?.items ?? []).map((item) =>
        getFragmentData(TransactionFieldsFragmentDoc, item)
      );
      const chargeItems = (chargeRes.data?.transactions?.items ?? []).map((item) =>
        getFragmentData(TransactionFieldsFragmentDoc, item)
      );
      const chargeFiltered = chargeItems.filter((tx) => {
        const opType = getRefundableOperationType(tx);
        return opType === 'bar' || opType === 'combo' || opType === 'tariff';
      });

      // Тарифы, которые уже активированы, не показываем в списке (возврату не подлежат)
      const tariffSubjectIds = [
        ...new Set(
          chargeFiltered
            .filter((tx) => getRefundableOperationType(tx) === 'tariff' && tx.subjectId)
            .map((tx) => tx.subjectId as string)
        ),
      ];
      const activatedTariffIds = new Set<string>();
      if (tariffSubjectIds.length > 0) {
        const tariffResults = await Promise.all(
          tariffSubjectIds.map((id) =>
            apolloClient.query({
              query: GetPlayerTariffDocument,
              variables: { id },
              fetchPolicy: 'network-only',
            })
          )
        );
        tariffResults.forEach((res, i) => {
          const pt = res.data?.playerTariff;
          if (pt?.activatedAt != null) {
            activatedTariffIds.add(tariffSubjectIds[i]);
          }
        });
      }
      const chargeFilteredExcludingActivatedTariffs = chargeFiltered.filter((tx) => {
        const opType = getRefundableOperationType(tx);
        if (opType !== 'tariff') return true;
        return tx.subjectId == null || !activatedTariffIds.has(tx.subjectId);
      });

      type OptionItem = {
        value: string;
        label: string;
        meta: {
          amountMajor: number;
          opType: string;
          paymentKind: RefundPaymentChannel;
          createdAt: string;
          orderId?: string | null;
          subjectId?: string | null;
        };
      };

      const mapTxToOption = (tx: {
        id: string;
        createdAt: string;
        amount: { minor: unknown };
        type: string;
        subject?: unknown;
        orderId?: string | null;
        subjectId?: string | null;
      }): OptionItem => {
        const amountMajor = convertMinorToMajor(tx.amount);
        const formattedAmount = formatMajor(amountMajor);
        const dateTime = new Date(tx.createdAt).toLocaleString(intl.locale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const paymentKind = getPaymentTypeKind(tx) ?? 'cash';
        const paymentLabel = intl.formatMessage({ id: `transactions.paymentType.${paymentKind}` as MessageKey });
        const opType = getRefundableOperationType(tx) ?? 'topUp';
        const operationLabel = intl.formatMessage({ id: `refund.spec.operationType.${opType}` as MessageKey });
        return {
          value: tx.id,
          label: buildRefundableTransactionLabel(dateTime, operationLabel, paymentLabel, formattedAmount),
          meta: {
            amountMajor,
            opType,
            paymentKind: paymentKind as RefundPaymentChannel,
            createdAt: tx.createdAt,
            orderId: tx.orderId ?? null,
            subjectId: tx.subjectId ?? null,
          },
        };
      };

      const mockItems: OptionItem[] =
        import.meta.env.DEV &&
        testPlayerId &&
        playerId === testPlayerId &&
        clubId
          ? buildMockTransactions({
              clubId,
              organizationId: club.organizationId,
              playerId: testPlayerId,
            })
              .filter((tx) => getRefundableOperationType(tx) !== null)
              .map(mapTxToOption)
          : [];

      const realOptions: OptionItem[] = [
        ...topUpItems.map(mapTxToOption),
        ...chargeFilteredExcludingActivatedTariffs.map(mapTxToOption),
      ];

      const all = [...mockItems, ...realOptions].sort(
        (a, b) => new Date(b.meta.createdAt).getTime() - new Date(a.meta.createdAt).getTime()
      );
      const paginated = all.slice(0, 50);

      const mapped = paginated.map(({ value, label, meta }) => ({
        value,
        label,
        meta: {
          amountMajor: meta.amountMajor,
          opType: meta.opType,
          paymentKind: meta.paymentKind,
          orderId: meta.orderId,
          subjectId: meta.subjectId,
        },
      }));

      return {
        items: mapped,
        hasMore: all.length > 50,
      };
    },
    [apolloClient, clubId, club.organizationId, convertMinorToMajor, formatMajor, intl, playerId, testPlayerId]
  );

  const loadTransactionsPageRef = useRef(loadTransactionsPageImpl);
  loadTransactionsPageRef.current = loadTransactionsPageImpl;
  const loadTransactionsPage = useCallback(
    (args: { offset: number; search?: string }) => loadTransactionsPageRef.current(args),
    []
  );

  const loadTransactionOneImpl = useCallback(
    async (id: string) => {
      if (!id) return null;
      if (import.meta.env.DEV && isMockTransactionId(id) && testPlayerId && clubId) {
        const mocks = buildMockTransactions({
          clubId,
          organizationId: club.organizationId,
          playerId: testPlayerId,
        });
        const tx = mocks.find((m) => m.id === id);
        if (!tx) return null;
        const amountMajor = convertMinorToMajor(tx.amount);
        const formattedAmount = formatMajor(amountMajor);
        const dateTime = new Date(tx.createdAt).toLocaleString(intl.locale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const paymentKind = getPaymentTypeKind(tx) ?? 'cash';
        const paymentLabel = intl.formatMessage({ id: `transactions.paymentType.${paymentKind}` as MessageKey });
        const opType = getRefundableOperationType(tx) ?? 'topUp';
        const operationLabel = intl.formatMessage({ id: `refund.spec.operationType.${opType}` as MessageKey });
        return {
          value: tx.id,
          label: buildRefundableTransactionLabel(
            dateTime,
            operationLabel,
            paymentLabel,
            formattedAmount
          ),
          meta: {
            amountMajor,
            opType: opType ?? 'topUp',
            paymentKind: paymentKind as RefundPaymentChannel,
            orderId: tx.orderId ?? null,
            subjectId: tx.subjectId ?? null,
          },
        };
      }
      const { data } = await apolloClient.query({
        query: GetTransactionDocument,
        variables: { id },
      });

      const transaction = data?.transaction
        ? getFragmentData(TransactionFieldsFragmentDoc, data.transaction)
        : null;

      if (!transaction) return null;

      const amountMajor = convertMinorToMajor(transaction.amount);
      const formattedAmount = formatMajor(amountMajor);
      const dateTime = new Date(transaction.createdAt).toLocaleString(intl.locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const paymentKind = getPaymentTypeKind(transaction);
      const paymentLabel = paymentKind ? intl.formatMessage({ id: `transactions.paymentType.${paymentKind}` as MessageKey }) : '—';
      const opType = getRefundableOperationType(transaction);
      const operationLabel = opType ? intl.formatMessage({ id: `refund.spec.operationType.${opType}` as MessageKey }) : '—';

      return {
        value: transaction.id,
        label: buildRefundableTransactionLabel(
          dateTime,
          operationLabel,
          paymentLabel,
          formattedAmount
        ),
        meta: {
          amountMajor,
          opType: opType ?? 'topUp',
          paymentKind: (paymentKind ?? 'cash') as RefundPaymentChannel,
          orderId: transaction.orderId ?? null,
          subjectId: transaction.subjectId ?? null,
        },
      };
    },
    [apolloClient, clubId, club.organizationId, convertMinorToMajor, formatMajor, intl, testPlayerId]
  );

  const loadTransactionOneRef = useRef(loadTransactionOneImpl);
  loadTransactionOneRef.current = loadTransactionOneImpl;
  const loadTransactionOne = useCallback(
    (id: string) => loadTransactionOneRef.current(id),
    []
  );

  const handleTransactionSelect = useCallback(
    (value: string, option?: {
      meta?: {
        paymentKind?: RefundPaymentChannel;
        amountMajor?: number;
        opType?: string;
        orderId?: string | null;
        subjectId?: string | null;
      };
    }) => {
      setTransactionId(value);
      setTransactionError(value ? null : t('financialOperations.modal.errors.transactionRequired'));
      if (option?.meta?.paymentKind) {
        setRefundChannel(option.meta.paymentKind);
      }
      if (option?.meta?.amountMajor !== undefined) {
        setSelectedTransactionAmount(option.meta.amountMajor);
        // Для бара сумму не подставляем — заполнится при выборе позиций или если позиция одна
        if (option?.meta?.opType !== 'bar') {
          setRefundAmount(String(option.meta.amountMajor));
        } else {
          setRefundAmount('');
        }
      } else {
        setSelectedTransactionAmount(undefined);
        setRefundAmount('');
      }
      setSelectedOpType(option?.meta?.opType ?? null);
      setSelectedOrderId(option?.meta?.orderId ?? null);
      setSelectedSubjectId(option?.meta?.subjectId ?? null);
    },
    [t]
  );

  const handleSubmit = useCallback(async () => {
    setReasonError(null);
    setAmountError(null);
    let hasError = false;
    if (!playerId) {
      setPlayerError(t('financialOperations.modal.errors.playerRequired'));
      hasError = true;
    }
    if (!transactionId) {
      setTransactionError(t('financialOperations.modal.errors.transactionRequired'));
      hasError = true;
    }
    const hasTagOrReason = (tagIds?.length ?? 0) > 0 || reason.trim().length > 0;
    if (!hasTagOrReason) {
      setReasonError(t('financialOperations.modal.errors.tagOrReasonRequired'));
      hasError = true;
    }
    const amountMajor = refundAmount ? parseFloat(refundAmount) : undefined;
    const amountInvalid = refundAmount === '' || Number.isNaN(amountMajor ?? NaN) || (amountMajor ?? 0) <= 0;
    if (amountInvalid) {
      setAmountError(t('financialOperations.modal.errors.amountRequired'));
      hasError = true;
    } else if (selectedOpType === 'bar' && refundPositions.length > 0) {
      const expectedSum = selectedPositionsSumMajor ?? 0;
      const actual = amountMajor ?? 0;
      if (selectedPositionIds.size === 0 || Math.abs(actual - expectedSum) > 0.005) {
        setAmountError(t('refund.spec.amountMustMatchSelectedPositions' as MessageKey));
        hasError = true;
      }
    }
    if (hasError) return;

    const rule = REFUND_CHANNEL_RULES[refundChannel];
    if (rule.requiresShift) {
      const ok = await requireShiftOpen();
      if (!ok) return;
    }

    const warehouseActionsToSend =
      Object.keys(positionWarehouseActions).length > 0
        ? { positionWarehouseActions: { ...positionWarehouseActions } }
        : {};

    void onSubmit?.({
      playerId,
      transactionId,
      refundChannel,
      ...(amountMajor !== undefined && !Number.isNaN(amountMajor) && { amountMajor }),
      ...(reason.trim() && { reason: reason.trim() }),
      ...(tagIds.length > 0 && { tagIds: [...tagIds] }),
      ...(selectedPositionIds.size > 0 && {
        selectedPositionIds: Array.from(selectedPositionIds),
      }),
      ...warehouseActionsToSend,
    });
  }, [onSubmit, playerId, transactionId, refundChannel, refundAmount, reason, tagIds, selectedPositionIds, positionWarehouseActions, selectedOpType, refundPositions.length, selectedPositionsSumMajor, requireShiftOpen, t]);

  const amountEmptyOrZero =
    refundAmount === '' ||
    Number.isNaN(parseFloat(refundAmount)) ||
    parseFloat(refundAmount) <= 0;
  const disableSubmit =
    isLoading || (transactionId != null && transactionId !== '' && amountEmptyOrZero);
  // Макс. сумма = оригинальная минус уже возвращённое (при частичном возврате)
  const maxAmount =
    selectedTransactionAmount !== undefined
      ? Math.max(0, selectedTransactionAmount - refundedAmountMajor)
      : undefined;

  // Подгоняем введённую сумму под остаток (если транзакция частично возвращена)
  useEffect(() => {
    if (maxAmount === undefined) return;
    const val = parseFloat(refundAmount);
    if (!Number.isNaN(val) && val > maxAmount) {
      setRefundAmount(String(maxAmount));
    }
  }, [maxAmount, refundAmount]);

  // Для бара сумма только от выбранных позиций, не редактируется вручную
  useEffect(() => {
    if (selectedOpType !== 'bar') return;
    if (selectedPositionIds.size === 0) {
      setRefundAmount('');
      return;
    }
    if (
      selectedPositionsSumMajor !== undefined &&
      maxAmount !== undefined &&
      selectedPositionsSumMajor <= maxAmount
    ) {
      setRefundAmount(String(selectedPositionsSumMajor));
    }
  }, [selectedOpType, selectedPositionIds.size, selectedPositionsSumMajor, maxAmount]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[600px] p-0">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <RotateCcw size={24} />
            </div>
            <div>
              <DialogTitle>Возврат</DialogTitle>
              <DialogDescription>
                Оформить возврат средств клиенту по выбранной операции. Сумма может быть возвращена
                полностью или частично.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4">
          <FieldSet>
            <Field>
              <FieldLabel className={playerError ? 'text-destructive' : undefined}>
                {t('financialOperations.modal.fields.player')}{' '}
                <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent>
                {playerError && <FieldError>{playerError}</FieldError>}
                <ClientSelect
                  value={playerId || undefined}
                  onChange={(value) => {
                    const val = (value as string) ?? '';
                    setPlayerId(val);
                    setPlayerError(val ? null : t('financialOperations.modal.errors.playerRequired'));
                  }}
                  allowClear
                  placeholder={t('financialOperations.modal.fields.playerPlaceholder')}
                />
              </FieldContent>
            </Field>
            <Field>
              <FieldLabel className={transactionError ? 'text-destructive' : undefined}>
                {t('financialOperations.modal.fields.transaction')}{' '}
                <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent>
                {transactionError && <FieldError>{transactionError}</FieldError>}
                <LazyLoadSelect
                  value={transactionId || undefined}
                  onChange={(value, option: unknown) => {
                    const val = (value as string) ?? '';
                    const opt = option as { meta?: { paymentKind?: RefundPaymentChannel; amountMajor?: number } } | undefined;
                    handleTransactionSelect(val, opt);
                  }}
                  loadPage={playerId ? loadTransactionsPage : undefined}
                  loadOne={playerId ? loadTransactionOne : undefined}
                  disabled={!playerId}
                  placeholder={
                    playerId
                      ? t('financialOperations.modal.fields.transactionPlaceholder')
                      : t('financialOperations.modal.fields.playerPlaceholder')
                  }
                  allowClear
                  showSearch
                  className="w-full"
                />
              </FieldContent>
            </Field>
            {transactionId && (
              <>
                {selectedOpType === 'tariff' && (selectedTariff || isMockTariff) && (
                  <Field>
                    <FieldLabel>{t('refund.spec.transactionContentTitle' as MessageKey)}</FieldLabel>
                    <FieldContent>
                      <div className="rounded-xl border border-border bg-card overflow-hidden">
                        <div className="flex items-center gap-3 px-4 py-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Clock className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground truncate">
                              {selectedTariff?.name ?? t('refund.spec.mockTariffName' as MessageKey)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </FieldContent>
                  </Field>
                )}
                {refundPositions.length > 0 && selectedOpType === 'combo' && (
                  <Field>
                    <FieldLabel>{t('refund.spec.transactionContentTitle' as MessageKey)}</FieldLabel>
                    <FieldContent>
                      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm max-h-52 overflow-y-auto">
                        {(() => {
                          const tariffs = refundPositions.filter((p) => p.type === 'tariff');
                          const products = refundPositions.filter((p) => p.type === 'product');
                          return (
                            <>
                              {tariffs.length > 0 && (
                                <>
                                  <div className="px-4 py-2.5 text-xs font-medium text-muted-foreground bg-muted/20 border-b border-border">
                                    {t('refund.spec.positionsTariffs' as MessageKey)}
                                  </div>
                                  {tariffs.map((pos) => (
                                    <div
                                      key={pos.id}
                                      className="flex items-center gap-3 px-4 py-2.5 border-b border-border/50 last:border-b-0"
                                    >
                                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Clock className="h-4 w-4" />
                                      </span>
                                      <p className="text-sm font-medium text-foreground truncate min-w-0 flex-1">
                                        {pos.quantity != null && pos.quantity > 1
                                          ? `${pos.name} — ${pos.quantity} ${t('refund.spec.quantityShort' as MessageKey)}`
                                          : pos.name}
                                      </p>
                                    </div>
                                  ))}
                                </>
                              )}
                              {products.length > 0 && (
                                <>
                                  <div className="px-4 py-2.5 text-xs font-medium text-muted-foreground bg-muted/20 border-b border-border">
                                    {t('refund.spec.positionsProducts' as MessageKey)}
                                  </div>
                                  {products.map((pos) => (
                                    <div
                                      key={pos.id}
                                      className="px-4 py-2.5 text-sm text-foreground border-b border-border/50 last:border-b-0"
                                    >
                                      {pos.quantity != null && pos.quantity > 1
                                        ? `${pos.name} — ${pos.quantity} ${t('refund.spec.quantityShort' as MessageKey)}`
                                        : pos.name}
                                    </div>
                                  ))}
                                </>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </FieldContent>
                  </Field>
                )}
                {refundPositions.length > 0 && selectedOpType === 'bar' && (
                  <Field>
                    <FieldLabel>{t('refund.spec.transactionContentTitle' as MessageKey)}</FieldLabel>
                    <FieldContent>
                      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
                        <div className="max-h-52 overflow-y-auto">
                          <div className="grid grid-cols-[auto_1fr_5.5rem_8.75rem] gap-3 px-4 py-2.5 text-xs font-medium text-muted-foreground bg-muted/20 border-b border-border items-center">
                            <label className="cursor-pointer flex items-center w-4">
                              <Checkbox
                                checked={
                                  refundPositions.length > 0 &&
                                  refundPositions.every((pos) => {
                                    const ids = pos.allIds ?? [pos.id];
                                    return ids.every((id) => selectedPositionIds.has(id));
                                  })
                                }
                                onChange={() => {
                                  const allSelected =
                                    refundPositions.length > 0 &&
                                    refundPositions.every((pos) => {
                                      const ids = pos.allIds ?? [pos.id];
                                      return ids.every((id) => selectedPositionIds.has(id));
                                    });
                                  if (allSelected) deselectAllPositions();
                                  else selectAllPositions();
                                }}
                              />
                            </label>
                            <span className="text-left">{t('refund.spec.positionsColumnProductName' as MessageKey)}</span>
                            <span className="text-right">{t('refund.spec.positionsColumnPrice' as MessageKey)}</span>
                            <div className="min-w-0">
                              <Select
                                size="small"
                                disabled={selectedPositionIds.size < 2}
                                placeholder={t('refund.spec.applyActionToAll' as MessageKey)}
                                allowClear
                                onChange={(value) => {
                                  if (value != null) applyActionToAllPositions(value as PositionWarehouseAction);
                                }}
                                options={WAREHOUSE_ACTION_OPTIONS.map((opt) => ({
                                  value: opt.value,
                                  label: t(opt.labelKey),
                                }))}
                                dropdownStyle={{ minWidth: 220 }}
                                className="w-full [&.ant-select]:text-xs [&_.ant-select-selector]:!min-h-6 [&_.ant-select-selector]:!h-6 [&_.ant-select-selection-item]:truncate"
                              />
                            </div>
                          </div>
                          {refundPositions.map((pos) => {
                            const ids = pos.allIds ?? [pos.id];
                            const allSelected = ids.every((id) => selectedPositionIds.has(id));
                            const rowTotalMinor = pos.priceMinor * BigInt(pos.quantity ?? 1);
                            return (
                              <div
                                key={pos.id}
                                className="grid grid-cols-[auto_1fr_5.5rem_8.75rem] gap-3 px-4 py-2.5 items-center border-b border-border/50 last:border-b-0 hover:bg-muted/20 transition-colors"
                              >
                                <label className="cursor-pointer flex items-center w-4">
                                  <Checkbox
                                    checked={allSelected}
                                    onChange={() => togglePositionSelection(pos)}
                                  />
                                </label>
                                <span className="text-sm text-foreground truncate min-w-0">
                                  {pos.quantity != null && pos.quantity > 1
                                    ? `${pos.name} — ${pos.quantity} ${t('refund.spec.quantityShort' as MessageKey)}`
                                    : pos.name}
                                </span>
                                <span className="text-sm font-medium text-foreground text-right tabular-nums">
                                  {formatMajor(convertMinorToMajor({ minor: rowTotalMinor }))}
                                </span>
                                <div className="min-w-0 w-full">
                                  <Select
                                    size="small"
                                    disabled={!allSelected}
                                    value={allSelected ? (positionWarehouseActions[pos.id] ?? 'return') : undefined}
                                    placeholder=""
                                    onChange={(value) => {
                                      if (value != null) {
                                        const action = value as PositionWarehouseAction;
                                        setPositionWarehouseActions((prev) => {
                                          const next = { ...prev };
                                          for (const id of ids) next[id] = action;
                                          return next;
                                        });
                                      }
                                    }}
                                    options={WAREHOUSE_ACTION_OPTIONS.map((opt) => ({
                                      value: opt.value,
                                      label: t(opt.labelKey),
                                    }))}
                                    dropdownStyle={{ minWidth: 280 }}
                                    popupClassName="refund-warehouse-dropdown text-xs"
                                    className="w-full [&.ant-select]:text-xs [&_.ant-select-selector]:!min-h-7 [&_.ant-select-selector]:!h-7 [&_.ant-select-selection-item]:truncate"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </FieldContent>
                  </Field>
                )}
                <Field>
                  <FieldLabel className={amountError ? 'text-destructive' : undefined}>
                    {t('refund.spec.amountToClient' as MessageKey)}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    {amountError && <FieldError>{amountError}</FieldError>}
                    <div className="rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 overflow-hidden">
                      <div className="flex items-stretch">
                        <div
                          className={
                            selectedOpType === 'bar'
                              ? 'flex-1 min-w-0 [&_.ant-input-number]:border-0 [&_.ant-input-number]:rounded-none [&_.ant-input-number]:shadow-none [&_.ant-input-number]:h-full [&_.ant-input-number-input]:border-0 [&_.ant-input-number]:!opacity-100 [&_input]:!text-foreground [&_input]:!bg-transparent [&_input[disabled]]:!text-foreground [&_input[disabled]]:!bg-transparent [&_input[disabled]]:!opacity-100'
                              : 'flex-1 min-w-0 [&_.ant-input-number]:border-0 [&_.ant-input-number]:rounded-none [&_.ant-input-number]:shadow-none [&_.ant-input-number]:h-full [&_.ant-input-number-input]:border-0'
                          }
                        >
                          <NumberInput
                            value={refundAmount ? parseFloat(refundAmount) : undefined}
                            onChange={(value) => {
                              setRefundAmount(value !== undefined ? String(value) : '');
                              setAmountError(null);
                            }}
                            placeholder={t('refund.spec.amountToClientPlaceholder' as MessageKey)}
                            min={0}
                            max={maxAmount}
                            step={0.01}
                            controls={false}
                            disabled={selectedOpType === 'bar'}
                            className="w-full h-full"
                            style={{ width: '100%' }}
                          />
                        </div>
                        <span className="shrink-0 flex items-center px-3 border-l border-input">
                          <span className="inline-flex items-center rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                            {t(`transactions.paymentType.${refundChannel}` as MessageKey)}
                          </span>
                        </span>
                      </div>
                      {maxAmount !== undefined && (
                        <p className="text-xs text-muted-foreground px-3 py-1.5 border-t border-input/60 bg-muted/30">
                          {intl.formatMessage(
                            { id: 'refund.spec.maxAmountConstraint' as MessageKey },
                            { amount: formatMajor(maxAmount) }
                          )}
                        </p>
                      )}
                    </div>
                  </FieldContent>
                </Field>
                <Field>
                  <FieldLabel className={reasonError ? 'text-destructive' : undefined}>
                    {t('transactions.view.tags')}
                  </FieldLabel>
                  <FieldContent>
                    <LazyLoadSelect
                      mode="multiple"
                      value={tagIds}
                      onChange={(value) => {
                        setTagIds((value as string[]) ?? []);
                        setReasonError(null);
                      }}
                      placeholder={t('transactions.filters.tagsPlaceholder')}
                      maxTagCount="responsive"
                      style={{ width: '100%' }}
                      loadPage={loadTagsPage}
                      loadOne={loadTagOne}
                    />
                  </FieldContent>
                </Field>
                <Field>
                  <FieldLabel className={reasonError ? 'text-destructive' : undefined}>
                    {t('financialOperations.modal.fields.reason')}
                  </FieldLabel>
                  <FieldContent>
                    {reasonError && <FieldError>{reasonError}</FieldError>}
                    <Input.TextArea
                      value={reason}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setReasonError(null);
                      }}
                      placeholder={t('financialOperations.modal.fields.reasonPlaceholder')}
                      rows={3}
                      style={{ width: '100%' }}
                      className="resize-none"
                      status={reasonError ? 'error' : undefined}
                    />
                  </FieldContent>
                </Field>
              </>
            )}
          </FieldSet>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Отмена
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={handleSubmit}
            disabled={disableSubmit}
          >
            {isLoading ? 'Обработка...' : 'Оформить возврат'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
