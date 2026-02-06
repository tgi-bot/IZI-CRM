import type { ApolloClient } from '@apollo/client';
import type { IntlShape } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import {
  ClubPlayerListFieldsFragmentDoc,
  CreateTopUpDocument,
  CreditBonusBalanceDocument,
  GetClubPlayerMinimalDocument,
  PayOrderDocument,
  PlayerFieldsFragmentDoc,
  TopUpSource,
  TransactionFieldsFragmentDoc,
  OrderFieldsFragmentDoc,
  OrderItemType,
  type CashboxAdapter,
  type PayOrderMutation,
  type PayOrderMutationVariables,
  type TransactionFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import type { CashboxFormatters } from '../types';
import { PaymentMethodKind } from '../types';
import { ReceiptOperationType } from './kkm-cashbox/api/types';
import { resolveProvider } from './resolveProvider';
import type {
  CashboxPayInput,
  CashboxPayResult,
  CashboxTopUpReceiptInput,
  CashboxTopUpRequest,
} from './types';
import type { CashboxProvider } from './types';
import type { AmountInput } from '@graphql/generated/graphql';
import { logger } from '../../logger';

export type CashboxRuntimeContext = {
  adapter: CashboxAdapter | null;
  apolloClient: ApolloClient;
  currencyMultiplier: number;
  formatters: CashboxFormatters;
  intl: IntlShape;
  snackbar: { warning: (message: string) => void };
  club: {
    name: string;
    currency: string | null;
    address?: string;
  };
  organization: {
    name: string;
  };
  cashboxConfig?: {
    cashier?: { value?: string | null } | null;
    countryCode?: string | null;
  } | null;
};

/**
 * Cashbox: public cashbox API used by UI.
 * - Orchestrates GraphQL mutations/queries
 * - Delegates receipt printing/fiscalization to provider (`charge`)
 */
export class Cashbox {
  private readonly provider: CashboxProvider;
  private readonly ui: { warn: (message: string) => void; t: (id: MessageKey) => string };

  constructor(private readonly ctx: CashboxRuntimeContext) {
    this.ui = {
      warn: (message) => this.ctx.snackbar.warning(message),
      t: (id) => this.ctx.intl.formatMessage({ id }),
    };

    this.provider = resolveProvider({
      adapter: this.ctx.adapter,
      countryCode: this.ctx.cashboxConfig?.countryCode ?? null,
      deps: {
        currencyMultiplier: this.ctx.currencyMultiplier,
        formatters: this.ctx.formatters,
        ui: { warn: this.ui.warn },
      },
    });
  }

  public async assertHealthy(): Promise<void> {
    try {
      const health = await this.provider.checkHealth();

      if (health.ok) return;

      logger.warn(health.errors.join('; '));
      throw new Error('Cashbox is not ready');
    } catch (e) {
      this.ui.warn(this.ui.t('cashbox.heartbeat.serverError'));
      throw e;
    }
  }

  public async pay(input: CashboxPayInput): Promise<CashboxPayResult> {
    await this.assertHealthy();
    await this.provider.charge({ operationType: ReceiptOperationType.OrderPayment, input });

    const payItems: Array<{ itemId: string; itemType: OrderItemType; bonusAmount?: AmountInput }> =
      input.items
        .filter((item) => !item.playerComboId)
        .map((item) => {
          const bonusMinor = input.bonusAmounts[item.id] || 0;
          const bonusMajor =
            bonusMinor > 0
              ? this.ctx.formatters.minorToMajor(bonusMinor, this.ctx.currencyMultiplier)
              : 0;
          const itemType =
            item.type === 'tariff'
              ? OrderItemType.Tariff
              : item.type === 'product'
                ? OrderItemType.Product
                : OrderItemType.Combo;

          return {
            itemId: item.id,
            itemType,
            bonusAmount: bonusMajor > 0 ? { major: bonusMajor } : undefined,
          };
        });

    const { data } = await this.ctx.apolloClient.mutate<
      PayOrderMutation,
      PayOrderMutationVariables
    >({
      mutation: PayOrderDocument,
      variables: { input: { orderId: input.orderId, items: payItems } },
    });

    if (!data?.payOrder) {
      throw new Error('Payment failed: no data returned');
    }

    const order = getFragmentData(OrderFieldsFragmentDoc, data.payOrder.order);

    return { order, transactionIds: data.payOrder.transactionIds };
  }

  public async topUp(params: {
    clubId: string;
    playerId: string;
    balanceType: 'gaming' | 'bonus';
    amountMajor: number;
    paymentMethod: PaymentMethodKind;
    tagIds?: string[];
    reason?: string;
  }): Promise<TransactionFieldsFragment | null> {
    const input: CashboxTopUpRequest = {
      clubId: params.clubId,
      playerId: params.playerId,
      balanceType: params.balanceType,
      amountMajor: params.amountMajor,
      paymentMethod: params.paymentMethod,
      tagIds: params.tagIds,
      reason: params.reason,
      cashierName: this.ctx.cashboxConfig?.cashier?.value ?? null,
      countryCode: this.ctx.cashboxConfig?.countryCode ?? null,
      club: {
        name: this.ctx.club.name,
        currency: this.ctx.club.currency,
        organizationName: this.ctx.organization.name,
        address: this.ctx.club.address ?? '',
      },
    };

    await this.assertHealthy();

    const { data: playerData } = await this.ctx.apolloClient.query({
      query: GetClubPlayerMinimalDocument,
      variables: { clubId: input.clubId, playerId: input.playerId },
      fetchPolicy: 'network-only',
    });

    const clubPlayer = playerData?.clubPlayer
      ? getFragmentData(ClubPlayerListFieldsFragmentDoc, playerData.clubPlayer)
      : null;
    const player = clubPlayer?.player
      ? getFragmentData(PlayerFieldsFragmentDoc, clubPlayer.player)
      : null;

    const receiptInput: CashboxTopUpReceiptInput = {
      player: {
        id: player?.id || input.playerId,
        name: player?.name ?? null,
        surname: player?.surname ?? null,
        phone: player?.phone ?? null,
        email: player?.email ?? null,
      },
      club: {
        name: input.club.name,
        currency: input.club.currency,
        organizationName: input.club.organizationName,
        address: input.club.address,
      },
      balanceType: input.balanceType,
      amountMajor: input.amountMajor,
      paymentMethod: input.paymentMethod,
      cashierName: input.cashierName ?? null,
      countryCode: input.countryCode ?? null,
    };

    await this.provider.charge({ operationType: ReceiptOperationType.TopUp, input: receiptInput });

    const tagIds = input.tagIds ?? [];

    if (input.balanceType === 'gaming') {
      const { data } = await this.ctx.apolloClient.mutate({
        mutation: CreateTopUpDocument,
        variables: {
          input: {
            clubId: input.clubId,
            playerId: input.playerId,
            amount: { major: input.amountMajor },
            source:
              input.paymentMethod === PaymentMethodKind.Cash
                ? TopUpSource.Cash
                : TopUpSource.PosTerminal,
            tagIds,
          },
        },
      });

      return data?.createTopUp
        ? getFragmentData(TransactionFieldsFragmentDoc, data.createTopUp)
        : null;
    }

    const reason = input.reason ?? this.ui.t('players.topUp.reason');

    const { data } = await this.ctx.apolloClient.mutate({
      mutation: CreditBonusBalanceDocument,
      variables: {
        input: {
          clubId: input.clubId,
          playerId: input.playerId,
          amount: { major: input.amountMajor },
          reason,
          tagIds,
        },
      },
    });

    return data?.creditBonusBalance
      ? getFragmentData(TransactionFieldsFragmentDoc, data.creditBonusBalance)
      : null;
  }
}
