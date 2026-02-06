import { EntityType } from './types';
import { Session } from './session/Session';
import { Transaction } from './transaction/Transaction';
import { Player } from './player/Player';
import { Order } from './order/Order';
import { Product } from './product/Product';
import { Device } from './device/Device';
import { Zone } from './zone/Zone';
import { Combo } from './combo/Combo';
import { Tariff } from './tariff/Tariff';
import { OrderTariff } from './order-tariff/OrderTariff';
import { OrderProduct } from './order-product/OrderProduct';
import { OrderCombo } from './order-combo/OrderCombo';
import { ProductOrder } from './product-order/ProductOrder';
import { Hold } from './hold/Hold';
import { MOCK_PROMO_CODE_ACTIVATIONS } from './promo-code-activation/mocks';
import { PromoCodeActivation } from './promo-code-activation/PromoCodeActivation';
import type { ApolloClient } from '@apollo/client';
import type { AccessKey } from '@/src/core';
import {
  GetProductDocument,
  GetComboDocument,
  GetTransactionDocument,
  TransactionFieldsFragmentDoc,
  ZoneFieldsFragmentDoc,
  GetZoneDocument,
  GetPlayerComboDocument,
  PlayerComboFieldsFragmentDoc,
  GetPlayerProductDocument,
  PlayerProductFieldsFragmentDoc,
  GetPlayerTariffDocument,
  PlayerTariffFieldsFragmentDoc,
  GetOrderDocument,
  OrderFieldsFragmentDoc,
  GetTariffDocument,
  GetClubPlayerDocument,
  ClubPlayerListFieldsFragmentDoc,
  GetPlayerProductOrderDocument,
  PlayerProductOrderFieldsFragmentDoc,
  type DeviceFieldsFragment,
  GetSessionDocument,
  SessionFieldsFragmentDoc,
  GetDeviceHoldDocument,
  DeviceHoldFieldsFragmentDoc,
  type DeviceHoldFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import type { ClubPlayerListFieldsFragment } from '@graphql/generated/graphql';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const encodeHold = (entity: DeviceHoldFieldsFragment | { id: string }) => ({
  holdId: entity.id,
});

const decodeHold = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeHold>
): Promise<DeviceHoldFieldsFragment | null> => {
  const { data } = await apolloClient.query({
    query: GetDeviceHoldDocument,
    variables: { id: idJson.holdId },
  });

  if (!data?.deviceHold) {
    return null;
  }

  return getFragmentData(DeviceHoldFieldsFragmentDoc, data.deviceHold);
};

const encodeSession = (entity: { id: string }) => ({ sessionId: entity.id });

const decodeSession = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeSession>
) => {
  const { data } = await apolloClient.query({
    query: GetSessionDocument,
    variables: { id: idJson.sessionId },
  });

  if (!data?.session) {
    return null;
  }

  return getFragmentData(SessionFieldsFragmentDoc, data.session);
};

const encodeTransaction = (entity: { id: string }) => ({ transactionId: entity.id });

const decodeTransaction = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeTransaction>
) => {
  const { data } = await apolloClient.query({
    query: GetTransactionDocument,
    variables: { id: idJson.transactionId },
  });

  if (!data?.transaction) {
    return null;
  }

  return getFragmentData(TransactionFieldsFragmentDoc, data.transaction);
};

const encodePlayer = (entity: { id: string } | { playerId: string; clubId: string }) => {
  if ('playerId' in entity && 'clubId' in entity) {
    return { playerId: entity.playerId, clubId: entity.clubId };
  }

  return { playerId: entity.id };
};

const decodePlayer = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodePlayer>
): Promise<ClubPlayerListFieldsFragment | null> => {
  const playerId = idJson.playerId;
  let clubId = 'clubId' in idJson ? idJson.clubId : undefined;

  if (!clubId) {
    const urlPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const clubIdMatch = urlPath.match(/\/clubs\/([^/]+)/);

    clubId = clubIdMatch?.[1];
  }

  if (!clubId) {
    return null;
  }

  const { data } = await apolloClient.query({
    query: GetClubPlayerDocument,
    variables: {
      clubId,
      playerId,
      playerFilter:
        playerId === UNKNOWN_GUEST_VALUE
          ? { hasPhone: false }
          : playerId
            ? { playerIds: [playerId] }
            : undefined,
    },
  });

  if (!data?.clubPlayer) {
    return null;
  }

  return getFragmentData(ClubPlayerListFieldsFragmentDoc, data.clubPlayer);
};

const encodeOrder = (entity: { id: string }) => ({ orderId: entity.id });

const decodeOrder = async (apolloClient: ApolloClient, idJson: ReturnType<typeof encodeOrder>) => {
  const { data } = await apolloClient.query({
    query: GetOrderDocument,
    variables: { id: idJson.orderId },
  });

  if (!data?.order) {
    return null;
  }

  return getFragmentData(OrderFieldsFragmentDoc, data.order);
};

const encodeProduct = (entity: { id: string }) => ({ productId: entity.id });

const decodeProduct = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeProduct>
) => {
  const { data } = await apolloClient.query({
    query: GetProductDocument,
    variables: { id: idJson.productId },
  });

  return data?.product ?? null;
};

const encodeDevice = (entity: { id: string }) => ({ deviceId: entity.id });

const decodeDevice = async (
  _apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeDevice>
) => {
  // Return minimal object with id to prevent infinite requests
  // The actual query will be made in Device.tsx with controlled variables
  return {
    id: idJson.deviceId,
  } as DeviceFieldsFragment;
};

const encodeZone = (entity: { id: string }) => ({ zoneId: entity.id });

const decodeZone = async (apolloClient: ApolloClient, idJson: ReturnType<typeof encodeZone>) => {
  const { data } = await apolloClient.query({
    query: GetZoneDocument,
    variables: {
      id: idJson.zoneId,
    },
  });

  if (data?.zone) {
    return getFragmentData(ZoneFieldsFragmentDoc, data.zone);
  }

  return null;
};

const encodeCombo = (entity: { id: string }) => ({ comboId: entity.id });

const decodeCombo = async (apolloClient: ApolloClient, idJson: ReturnType<typeof encodeCombo>) => {
  const { data } = await apolloClient.query({
    query: GetComboDocument,
    variables: { id: idJson.comboId },
  });

  return data?.combo ?? null;
};

const encodeClubTariff = (entity: { id: string }) => ({ clubTariffId: entity.id });

const decodeClubTariff = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeClubTariff>
) => {
  const { data } = await apolloClient.query({
    query: GetTariffDocument,
    variables: { id: idJson.clubTariffId },
  });

  return data?.tariff ?? null;
};

const encodePlayerTariff = (entity: { id: string }) => ({ playerTariffId: entity.id });

const decodePlayerTariff = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodePlayerTariff>
) => {
  const { data } = await apolloClient.query({
    query: GetPlayerTariffDocument,
    variables: { id: idJson.playerTariffId },
  });

  if (!data?.playerTariff) {
    return null;
  }

  return getFragmentData(PlayerTariffFieldsFragmentDoc, data.playerTariff);
};

const encodePlayerProduct = (entity: { id: string }) => ({ playerProductId: entity.id });

const decodePlayerProduct = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodePlayerProduct>
) => {
  const { data } = await apolloClient.query({
    query: GetPlayerProductDocument,
    variables: { id: idJson.playerProductId },
  });

  if (!data?.playerProduct) {
    return null;
  }

  return getFragmentData(PlayerProductFieldsFragmentDoc, data.playerProduct);
};

const encodePlayerCombo = (entity: { id: string }) => ({ playerComboId: entity.id });

const decodePlayerCombo = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodePlayerCombo>
) => {
  const { data } = await apolloClient.query({
    query: GetPlayerComboDocument,
    variables: { id: idJson.playerComboId },
  });

  if (!data?.playerCombo) {
    return null;
  }

  return getFragmentData(PlayerComboFieldsFragmentDoc, data.playerCombo);
};

const encodeProductOrder = (entity: { id: string }) => ({ productOrderId: entity.id });

const decodeProductOrder = async (
  apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodeProductOrder>
) => {
  const { data } = await apolloClient.query({
    query: GetPlayerProductOrderDocument,
    variables: { id: idJson.productOrderId },
  });

  if (!data?.playerProductOrder) {
    return null;
  }

  return getFragmentData(PlayerProductOrderFieldsFragmentDoc, data.playerProductOrder);
};

const encodePromoCodeActivation = (entity: { id: string }) => ({
  promoCodeActivationId: entity.id,
});

const decodePromoCodeActivation = async (
  _apolloClient: ApolloClient,
  idJson: ReturnType<typeof encodePromoCodeActivation>
) => {
  const activation = MOCK_PROMO_CODE_ACTIVATIONS.find((a) => a.id === idJson.promoCodeActivationId);

  if (activation) {
    return activation;
  }

  // Return minimal object if not found, so modal still opens
  return {
    id: idJson.promoCodeActivationId,
    activatedAt: Date.now(),
    clientId: '',
    clientName: '',
    promoCodeId: '',
    promoCode: '',
    bonusAmount: 0,
  };
};

export const entityRegistry = {
  [EntityType.HOLD]: {
    type: EntityType.HOLD,
    component: Hold,
    titleKey: 'common.entityTitles.hold',
    paramName: 'holdId',
    encodeEntity: encodeHold,
    decodeEntity: decodeHold,
    access: 'club.base',
  },
  [EntityType.SESSION]: {
    type: EntityType.SESSION,
    component: Session,
    titleKey: 'common.entityTitles.session',
    paramName: 'sessionId',
    encodeEntity: encodeSession,
    decodeEntity: decodeSession,
    access: 'club.base',
  },
  [EntityType.TRANSACTION]: {
    type: EntityType.TRANSACTION,
    component: Transaction,
    titleKey: 'common.entityTitles.transaction',
    paramName: 'transactionId',
    encodeEntity: encodeTransaction,
    decodeEntity: decodeTransaction,
    access: 'club.base',
  },
  [EntityType.PLAYER]: {
    type: EntityType.PLAYER,
    component: Player,
    titleKey: 'common.entityTitles.player',
    paramName: 'playerId',
    encodeEntity: encodePlayer,
    decodeEntity: decodePlayer,
    access: 'club.base',
  },
  [EntityType.ORDER]: {
    type: EntityType.ORDER,
    component: Order,
    titleKey: 'common.entityTitles.order',
    paramName: 'orderId',
    encodeEntity: encodeOrder,
    decodeEntity: decodeOrder,
    access: 'club.base',
  },
  [EntityType.PRODUCT]: {
    type: EntityType.PRODUCT,
    component: Product,
    titleKey: 'common.entityTitles.product',
    paramName: 'productId',
    encodeEntity: encodeProduct,
    decodeEntity: decodeProduct,
    access: 'club.base',
  },
  [EntityType.DEVICE]: {
    type: EntityType.DEVICE,
    component: Device,
    titleKey: 'common.entityTitles.device',
    paramName: 'deviceId',
    encodeEntity: encodeDevice,
    decodeEntity: decodeDevice,
    access: 'club.base',
  },
  [EntityType.ZONE]: {
    type: EntityType.ZONE,
    component: Zone,
    titleKey: 'common.entityTitles.zone',
    paramName: 'zoneId',
    encodeEntity: encodeZone,
    decodeEntity: decodeZone,
    access: 'club.base',
  },
  [EntityType.COMBO]: {
    type: EntityType.COMBO,
    component: Combo,
    titleKey: 'common.entityTitles.combo',
    paramName: 'comboId',
    encodeEntity: encodeCombo,
    decodeEntity: decodeCombo,
    access: 'club.base',
  },
  [EntityType.CLUB_TARIFF]: {
    type: EntityType.CLUB_TARIFF,
    component: Tariff,
    titleKey: 'common.entityTitles.tariff',
    paramName: 'clubTariffId',
    encodeEntity: encodeClubTariff,
    decodeEntity: decodeClubTariff,
    access: 'club.base',
  },
  [EntityType.PLAYER_TARIFF]: {
    type: EntityType.PLAYER_TARIFF,
    component: OrderTariff,
    titleKey: 'common.entityTitles.playerTariff',
    paramName: 'playerTariffId',
    encodeEntity: encodePlayerTariff,
    decodeEntity: decodePlayerTariff,
    access: 'club.base',
  },
  [EntityType.PLAYER_PRODUCT]: {
    type: EntityType.PLAYER_PRODUCT,
    component: OrderProduct,
    titleKey: 'common.entityTitles.playerProduct',
    paramName: 'playerProductId',
    encodeEntity: encodePlayerProduct,
    decodeEntity: decodePlayerProduct,
    access: 'club.base',
  },
  [EntityType.PLAYER_COMBO]: {
    type: EntityType.PLAYER_COMBO,
    component: OrderCombo,
    titleKey: 'common.entityTitles.playerCombo',
    paramName: 'playerComboId',
    encodeEntity: encodePlayerCombo,
    decodeEntity: decodePlayerCombo,
    access: 'club.base',
  },
  [EntityType.PRODUCT_ORDER]: {
    type: EntityType.PRODUCT_ORDER,
    component: ProductOrder,
    titleKey: 'common.entityTitles.productOrder',
    paramName: 'productOrderId',
    encodeEntity: encodeProductOrder,
    decodeEntity: decodeProductOrder,
    access: 'club.base',
  },
  [EntityType.PROMO_CODE_ACTIVATION]: {
    type: EntityType.PROMO_CODE_ACTIVATION,
    component: PromoCodeActivation,
    titleKey: 'common.entityTitles.promoCodeActivation',
    paramName: 'promoCodeActivationId',
    encodeEntity: encodePromoCodeActivation,
    decodeEntity: decodePromoCodeActivation,
    access: 'club.base',
  },
} as const satisfies Record<
  EntityType,
  Record<string, unknown> & { access?: AccessKey | readonly AccessKey[] }
>;
