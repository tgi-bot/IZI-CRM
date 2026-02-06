import { useCallback, useEffect, useMemo, useState } from 'react';
import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import type { ClubPlayerListFieldsFragment, OrderFieldsFragment } from '@graphql/generated/graphql';
import {
  ClubPlayerWithBalancesFieldsFragmentDoc,
  GetClubPlayerForPaymentDocument,
  PlayerComboListItemFragmentDoc,
  PlayerProductListItemFragmentDoc,
  PlayerTariffListItemFragmentDoc,
  type GetClubPlayerForPaymentQuery,
  type GetClubPlayerForPaymentQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { extractMinor } from '@/src/components';
import type { OrderItem } from '../types';

const UNKNOWN_GUEST_VALUE = '__unknown_guest__';

function calculateMaxBonus(item: OrderItem): number {
  const totalPrice = (item.price || 0) * (item.quantity || 0);
  const result = Math.floor((totalPrice * (item.maxBonusPercent || 0)) / 100);

  return Number.isNaN(result) ? 0 : result;
}

function distributeBonuses(
  items: OrderItem[],
  quantities: Record<string, number>,
  totalBonus: number
): Record<string, number> {
  const bonusAmounts: Record<string, number> = {};
  let remaining = totalBonus;

  for (const item of items) {
    if (remaining <= 0 || item.playerComboId) continue;
    const quantity = quantities[item.id] || item.quantity;
    const maxBonus = calculateMaxBonus({ ...item, quantity });
    const bonus = Math.min(remaining, maxBonus);

    bonusAmounts[item.id] = bonus;
    remaining -= bonus;
  }

  return bonusAmounts;
}

export const useOrderPayment = (order: OrderFieldsFragment | null, _updateKey?: number) => {
  const items = useMemo(() => {
    if (!order) return [];

    const result: OrderItem[] = [];
    const combosMap = new Map<string, string>();

    order.playerCombos?.forEach((combo) => {
      if (!combo) return;
      const comboData = getFragmentData(PlayerComboListItemFragmentDoc, combo);

      combosMap.set(comboData.id, comboData.name);
    });

    order.playerTariffs?.forEach((tariff) => {
      if (!tariff) return;
      const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, tariff);

      result.push({
        id: tariffData.id,
        type: 'tariff',
        name: tariffData.name,
        price: extractMinor(tariffData.price),
        maxBonusPercent: Number(tariffData.maxBonusPercent ?? 0),
        playerComboId: tariffData.playerComboId ?? undefined,
        comboName: tariffData.playerComboId ? combosMap.get(tariffData.playerComboId) : undefined,
        quantity: 1,
        originalId: tariffData.tariffId,
        comment: tariffData.comment ?? undefined,
      });
    });

    order.playerProducts?.forEach((product) => {
      if (!product) return;
      const productData = getFragmentData(PlayerProductListItemFragmentDoc, product);

      result.push({
        id: productData.id,
        type: 'product',
        name: productData.name,
        price: extractMinor(productData.price),
        maxBonusPercent: Number(productData.maxBonusPercent ?? 0),
        playerComboId: productData.playerComboId ?? undefined,
        comboName: productData.playerComboId ? combosMap.get(productData.playerComboId) : undefined,
        quantity: 1,
        originalId: productData.productId,
        comment: productData.comment ?? undefined,
      });
    });

    order.playerCombos?.forEach((combo) => {
      if (!combo) return;
      const comboData = getFragmentData(PlayerComboListItemFragmentDoc, combo);

      result.push({
        id: comboData.id,
        type: 'combo',
        name: comboData.name,
        price: extractMinor(comboData.price),
        maxBonusPercent: Number(comboData.maxBonusPercent ?? 0),
        quantity: 1,
        originalId: comboData.comboId,
        comment: comboData.comment ?? undefined,
      });
    });

    return result;
  }, [extractMinor, order]);

  const orderId = order?.id;
  const clubId = order?.clubId;
  const [bonusAmounts, setBonusAmounts] = useState<Record<string, number>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const isUnknownGuest = useMemo(
    () => !order?.playerId || order.playerId === UNKNOWN_GUEST_VALUE,
    [order?.playerId]
  );

  const shouldFetchClient = clubId && order?.playerId && !isUnknownGuest;

  const { data: clubPlayerData } = useSuspenseQuery<
    GetClubPlayerForPaymentQuery,
    GetClubPlayerForPaymentQueryVariables
  >(
    GetClubPlayerForPaymentDocument,
    !shouldFetchClient
      ? skipToken
      : {
          variables: {
            filters: {
              clubId: clubId || '',
              players: {
                playerIds: [order.playerId],
              },
            },
          },
        }
  );

  const clubPlayer = useMemo(() => {
    if (!shouldFetchClient || !clubPlayerData?.clubPlayers?.items?.[0]) return null;

    return getFragmentData(
      ClubPlayerWithBalancesFieldsFragmentDoc,
      clubPlayerData.clubPlayers.items[0]
    );
  }, [shouldFetchClient, clubPlayerData]);

  const clientGameBalance = useMemo(
    () => (clubPlayer ? extractMinor(clubPlayer.gamingBalance) : 0),
    [clubPlayer]
  );
  const clientBonusBalance = useMemo(
    () => (clubPlayer ? extractMinor(clubPlayer.bonusBalance) : 0),
    [clubPlayer]
  );

  useEffect(() => {
    const initialQuantities: Record<string, number> = {};

    items.forEach((item) => {
      initialQuantities[item.id] = item.quantity;
    });
    setQuantities(initialQuantities);
  }, [orderId, items]);

  useEffect(() => {
    setBonusAmounts({});
  }, [orderId]);

  const maxBonuses = useMemo(() => {
    const maxes: Record<string, number> = {};

    items.forEach((item) => {
      if (!item.playerComboId) {
        const quantity = quantities[item.id] || item.quantity;

        maxes[item.id] = calculateMaxBonus({ ...item, quantity });
      }
    });

    return maxes;
  }, [items, quantities]);

  const maxTotalBonus = useMemo(() => {
    const calculatedMax = Object.values(maxBonuses).reduce((sum, max) => sum + (max || 0), 0);

    if (isUnknownGuest) return 0;

    return Math.min(calculatedMax, clientBonusBalance || 0);
  }, [maxBonuses, isUnknownGuest, clientBonusBalance]);

  const totalBonus = useMemo(() => {
    return Object.values(bonusAmounts).reduce((sum, bonus) => sum + (bonus || 0), 0);
  }, [bonusAmounts]);

  const totalAmount = useMemo(() => {
    return items.reduce((sum, item) => {
      const quantity = quantities[item.id] || item.quantity;

      return sum + (item.price || 0) * quantity;
    }, 0);
  }, [items, quantities]);

  const totalCash = useMemo(() => totalAmount - totalBonus, [totalAmount, totalBonus]);

  const setTotalBonus = useCallback(
    (value: number) => {
      const clampedValue = Math.max(0, value);

      setBonusAmounts(distributeBonuses(items, quantities, clampedValue));
    },
    [items, quantities]
  );

  const setItemBonus = useCallback(
    (itemId: string, value: number) => {
      const item = items.find((i) => i.id === itemId);

      if (!item || item.playerComboId) return;
      const maxBonus = maxBonuses[itemId] || 0;
      const clampedValue = Math.max(0, Math.min(value, maxBonus));

      setBonusAmounts((prev) => ({ ...prev, [itemId]: clampedValue }));
    },
    [items, maxBonuses]
  );

  const setItemQuantity = useCallback((itemId: string, value: number) => {
    const clampedValue = Math.max(1, value);

    setQuantities((prev) => ({ ...prev, [itemId]: clampedValue }));
    setBonusAmounts((prev) => {
      const updated = { ...prev };

      delete updated[itemId];

      return updated;
    });
  }, []);

  const exceedsMax = useMemo(() => totalBonus > maxTotalBonus, [totalBonus, maxTotalBonus]);

  const hasSufficientBalance = useMemo(() => {
    if (isUnknownGuest) return false;

    return totalBonus <= clientBonusBalance && totalCash <= clientGameBalance;
  }, [isUnknownGuest, totalBonus, totalCash, clientBonusBalance, clientGameBalance]);

  const isValid = useMemo(() => {
    if (totalBonus > maxTotalBonus || totalCash < 0) return false;

    return Object.entries(bonusAmounts).every(
      ([itemId, bonus]) => (maxBonuses[itemId] ?? Infinity) >= bonus
    );
  }, [totalBonus, maxTotalBonus, totalCash, bonusAmounts, maxBonuses]);

  return {
    items,
    quantities,
    bonusAmounts,
    maxBonuses,
    maxTotalBonus,
    totalBonus,
    totalCash,
    totalAmount,
    isValid,
    exceedsMax,
    setTotalBonus,
    setItemBonus,
    setItemQuantity,
    isUnknownGuest,
    client:
      clubPlayer && clubId
        ? ({
            playerId: clubPlayer.playerId,
            clubId: clubId,
            gamingBalance: clubPlayer.gamingBalance,
            bonusBalance: clubPlayer.bonusBalance,
            player: clubPlayer.player,
            notes: null,
            createdAt: new Date(0).toISOString(),
            updatedAt: new Date(0).toISOString(),
            totalPlayTimeMinutes: 0,
            totalSpent: { minor: 0 },
            sessionsCount: 0,
            lastVisitAt: null,
            groups: [],
          } as ClubPlayerListFieldsFragment)
        : null,
    clientGameBalance,
    clientBonusBalance,
    hasSufficientBalance,
  };
};
