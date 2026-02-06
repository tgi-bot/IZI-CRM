import type { CSSProperties } from 'react';
import type { IntlShape } from 'react-intl';
import {
  OrderStatus as GraphQLOrderStatus,
  OrderPaymentStatus as GraphQLOrderPaymentStatus,
  PlayerProductStatus as GraphQLPlayerProductStatus,
  PlayerTariffStatus as GraphQLPlayerTariffStatus,
  PlayerProductOrderStatus as GraphQLPlayerProductOrderStatus,
} from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

/**
 * Цвета для статусов (RGB)
 */
const STATUS_COLORS = {
  success: { r: 16, g: 185, b: 129 }, // emerald-500
  warning: { r: 245, g: 158, b: 11 }, // amber-500
  error: { r: 239, g: 68, b: 68 }, // red-500
  info: { r: 59, g: 130, b: 246 }, // blue-500
  neutral: { r: 100, g: 116, b: 139 }, // slate-500
} as const;

export type StatusVariant = keyof typeof STATUS_COLORS;
/**
 * Получить inline стили для Badge статуса
 */
export const formatStatusBadgeStyle = (variant: StatusVariant): CSSProperties => {
  const color = STATUS_COLORS[variant];

  return {
    backgroundColor: `rgba(${color.r}, ${color.g}, ${color.b}, 0.1)`,
    color: `rgb(${color.r}, ${color.g}, ${color.b})`,
    borderColor: `rgba(${color.r}, ${color.g}, ${color.b}, 0.2)`,
  };
};

/**
 * Результат форматирования статуса
 */
export interface StatusFormat {
  label: string;
  style: CSSProperties;
}
/**
 * Маппинг GraphQL OrderStatus на i18n ключи
 */
export const ORDER_STATUS_LABEL_IDS: Record<GraphQLOrderStatus, MessageKey> = {
  [GraphQLOrderStatus.Draft]: 'formatters.orderStatus.draft',
  [GraphQLOrderStatus.Committed]: 'formatters.orderStatus.committed',
} satisfies Record<GraphQLOrderStatus, MessageKey>;
/**
 * Маппинг GraphQL OrderStatus на варианты стилей
 */
export const ORDER_STATUS_STYLE_VARIANTS: Record<GraphQLOrderStatus, StatusVariant> = {
  [GraphQLOrderStatus.Draft]: 'warning',
  [GraphQLOrderStatus.Committed]: 'success',
} satisfies Record<GraphQLOrderStatus, StatusVariant>;
/**
 * Получить i18n ключ для статуса заказа (из GraphQL)
 */
export function getOrderStatusMessageKey(status: GraphQLOrderStatus): MessageKey {
  return mapEnumStrict(ORDER_STATUS_LABEL_IDS, status);
}

/**
 * Получить вариант стиля для статуса заказа (из GraphQL)
 */
export function getOrderStatusStyleVariant(status: GraphQLOrderStatus): StatusVariant {
  return mapEnumStrict(ORDER_STATUS_STYLE_VARIANTS, status);
}

/**
 * Получить label и стили для статуса заказа (из GraphQL)
 */
export function formatGraphQLOrderStatus(
  status: GraphQLOrderStatus,
  intl: IntlShape
): StatusFormat {
  const labelId = getOrderStatusMessageKey(status);
  const variant = getOrderStatusStyleVariant(status);

  return {
    label: intl.formatMessage({ id: labelId }),
    style: formatStatusBadgeStyle(variant),
  };
}

/**
 * Маппинг GraphQL OrderPaymentStatus на i18n ключи
 */
export const ORDER_PAYMENT_STATUS_LABEL_IDS: Record<GraphQLOrderPaymentStatus, MessageKey> = {
  [GraphQLOrderPaymentStatus.Unpaid]: 'formatters.orderPaymentStatus.unpaid',
  [GraphQLOrderPaymentStatus.Paid]: 'formatters.orderPaymentStatus.paid',
} satisfies Record<GraphQLOrderPaymentStatus, MessageKey>;
/**
 * Маппинг GraphQL OrderPaymentStatus на варианты стилей
 */
export const ORDER_PAYMENT_STATUS_STYLE_VARIANTS: Record<GraphQLOrderPaymentStatus, StatusVariant> =
  {
    [GraphQLOrderPaymentStatus.Unpaid]: 'warning',
    [GraphQLOrderPaymentStatus.Paid]: 'success',
  } satisfies Record<GraphQLOrderPaymentStatus, StatusVariant>;
/**
 * Получить i18n ключ для статуса оплаты заказа (из GraphQL)
 */
export function getOrderPaymentStatusMessageKey(status: GraphQLOrderPaymentStatus): MessageKey {
  return mapEnumStrict(ORDER_PAYMENT_STATUS_LABEL_IDS, status);
}

/**
 * Получить вариант стиля для статуса оплаты заказа (из GraphQL)
 */
export function getOrderPaymentStatusStyleVariant(
  status: GraphQLOrderPaymentStatus
): StatusVariant {
  return mapEnumStrict(ORDER_PAYMENT_STATUS_STYLE_VARIANTS, status);
}

/**
 * Получить label и стили для статуса оплаты заказа (из GraphQL)
 */
export function formatGraphQLOrderPaymentStatus(
  status: GraphQLOrderPaymentStatus,
  intl: IntlShape
): StatusFormat {
  const labelId = getOrderPaymentStatusMessageKey(status);
  const variant = getOrderPaymentStatusStyleVariant(status);

  return {
    label: intl.formatMessage({ id: labelId }),
    style: formatStatusBadgeStyle(variant),
  };
}

/**
 * Маппинг GraphQL PlayerProductStatus на i18n ключи
 */
export const PLAYER_PRODUCT_STATUS_LABEL_IDS: Record<GraphQLPlayerProductStatus, MessageKey> = {
  [GraphQLPlayerProductStatus.Draft]: 'formatters.playerProductStatus.draft',
  [GraphQLPlayerProductStatus.Committed]: 'formatters.playerProductStatus.committed',
  [GraphQLPlayerProductStatus.Activated]: 'formatters.playerProductStatus.activated',
} satisfies Record<GraphQLPlayerProductStatus, MessageKey>;
/**
 * Маппинг GraphQL PlayerProductStatus на варианты стилей
 */
export const PLAYER_PRODUCT_STATUS_STYLE_VARIANTS: Record<
  GraphQLPlayerProductStatus,
  StatusVariant
> = {
  [GraphQLPlayerProductStatus.Draft]: 'warning',
  [GraphQLPlayerProductStatus.Committed]: 'success',
  [GraphQLPlayerProductStatus.Activated]: 'info',
} satisfies Record<GraphQLPlayerProductStatus, StatusVariant>;
/**
 * Получить i18n ключ для статуса товара (из GraphQL)
 */
export function getPlayerProductStatusMessageKey(status: GraphQLPlayerProductStatus): MessageKey {
  return mapEnumStrict(PLAYER_PRODUCT_STATUS_LABEL_IDS, status);
}

/**
 * Получить вариант стиля для статуса товара (из GraphQL)
 */
export function getPlayerProductStatusStyleVariant(
  status: GraphQLPlayerProductStatus
): StatusVariant {
  return mapEnumStrict(PLAYER_PRODUCT_STATUS_STYLE_VARIANTS, status);
}

/**
 * Получить label и стили для статуса товара (из GraphQL)
 */
export function formatGraphQLPlayerProductStatus(
  status: GraphQLPlayerProductStatus,
  intl: IntlShape
): StatusFormat {
  const labelId = getPlayerProductStatusMessageKey(status);
  const variant = getPlayerProductStatusStyleVariant(status);

  return {
    label: intl.formatMessage({ id: labelId }),
    style: formatStatusBadgeStyle(variant),
  };
}

/**
 * Маппинг GraphQL PlayerTariffStatus на i18n ключи
 */
export const PLAYER_TARIFF_STATUS_LABEL_IDS: Record<GraphQLPlayerTariffStatus, MessageKey> = {
  [GraphQLPlayerTariffStatus.Draft]: 'formatters.playerTariffStatus.draft',
  [GraphQLPlayerTariffStatus.Committed]: 'formatters.playerTariffStatus.committed',
  [GraphQLPlayerTariffStatus.Activated]: 'formatters.playerTariffStatus.activated',
  [GraphQLPlayerTariffStatus.Completed]: 'formatters.playerTariffStatus.completed',
} satisfies Record<GraphQLPlayerTariffStatus, MessageKey>;
/**
 * Маппинг GraphQL PlayerTariffStatus на варианты стилей
 */
export const PLAYER_TARIFF_STATUS_STYLE_VARIANTS: Record<GraphQLPlayerTariffStatus, StatusVariant> =
  {
    [GraphQLPlayerTariffStatus.Draft]: 'warning',
    [GraphQLPlayerTariffStatus.Committed]: 'success',
    [GraphQLPlayerTariffStatus.Activated]: 'info',
    [GraphQLPlayerTariffStatus.Completed]: 'neutral',
  } satisfies Record<GraphQLPlayerTariffStatus, StatusVariant>;
/**
 * Получить i18n ключ для статуса тарифа (из GraphQL)
 */
export function getPlayerTariffStatusMessageKey(status: GraphQLPlayerTariffStatus): MessageKey {
  return mapEnumStrict(PLAYER_TARIFF_STATUS_LABEL_IDS, status);
}

/**
 * Получить вариант стиля для статуса тарифа (из GraphQL)
 */
export function getPlayerTariffStatusStyleVariant(
  status: GraphQLPlayerTariffStatus
): StatusVariant {
  return mapEnumStrict(PLAYER_TARIFF_STATUS_STYLE_VARIANTS, status);
}

/**
 * Получить label и стили для статуса тарифа (из GraphQL)
 */
export function formatGraphQLPlayerTariffStatus(
  status: GraphQLPlayerTariffStatus,
  intl: IntlShape
): StatusFormat {
  const labelId = getPlayerTariffStatusMessageKey(status);
  const variant = getPlayerTariffStatusStyleVariant(status);

  return {
    label: intl.formatMessage({ id: labelId }),
    style: formatStatusBadgeStyle(variant),
  };
}

/**
 * Маппинг GraphQL PlayerProductOrderStatus на i18n ключи
 */
export const PLAYER_PRODUCT_ORDER_STATUS_LABEL_IDS: Record<
  GraphQLPlayerProductOrderStatus,
  MessageKey
> = {
  [GraphQLPlayerProductOrderStatus.Pending]: 'formatters.playerProductOrderStatus.pending',
  [GraphQLPlayerProductOrderStatus.Preparing]: 'formatters.playerProductOrderStatus.preparing',
  [GraphQLPlayerProductOrderStatus.Prepared]: 'formatters.playerProductOrderStatus.prepared',
  [GraphQLPlayerProductOrderStatus.Delivered]: 'formatters.playerProductOrderStatus.delivered',
} satisfies Record<GraphQLPlayerProductOrderStatus, MessageKey>;
/**
 * Маппинг GraphQL PlayerProductOrderStatus на варианты стилей
 */
export const PLAYER_PRODUCT_ORDER_STATUS_STYLE_VARIANTS: Record<
  GraphQLPlayerProductOrderStatus,
  StatusVariant
> = {
  [GraphQLPlayerProductOrderStatus.Pending]: 'warning',
  [GraphQLPlayerProductOrderStatus.Preparing]: 'info',
  [GraphQLPlayerProductOrderStatus.Prepared]: 'success',
  [GraphQLPlayerProductOrderStatus.Delivered]: 'neutral',
} satisfies Record<GraphQLPlayerProductOrderStatus, StatusVariant>;
/**
 * Получить i18n ключ для статуса заказа выдачи бара (из GraphQL)
 */
export function getPlayerProductOrderStatusMessageKey(
  status: GraphQLPlayerProductOrderStatus
): MessageKey {
  return mapEnumStrict(PLAYER_PRODUCT_ORDER_STATUS_LABEL_IDS, status);
}

/**
 * Получить вариант стиля для статуса заказа выдачи бара (из GraphQL)
 */
export function getPlayerProductOrderStatusStyleVariant(
  status: GraphQLPlayerProductOrderStatus
): StatusVariant {
  return mapEnumStrict(PLAYER_PRODUCT_ORDER_STATUS_STYLE_VARIANTS, status);
}

/**
 * Получить label и стили для статуса заказа выдачи бара (из GraphQL)
 */
export function formatGraphQLPlayerProductOrderStatus(
  status: GraphQLPlayerProductOrderStatus,
  intl: IntlShape
): StatusFormat {
  const labelId = getPlayerProductOrderStatusMessageKey(status);
  const variant = getPlayerProductOrderStatusStyleVariant(status);

  return {
    label: intl.formatMessage({ id: labelId }),
    style: formatStatusBadgeStyle(variant),
  };
}
