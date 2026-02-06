import type { IntlShape } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import {
  AccountType,
  CashboxAdapter,
  ClubFeature,
  DeviceType,
  ChargeSubject,
  ExpirationRuleType,
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
  PaymentProviderCode,
  PlayerProductOrderStatus,
  PlayerProductStatus,
  PlayerTariffStatus,
  PurchaseChannel,
  SystemUserRole,
  SessionStatus,
  TimeUnit,
  TopUpSource,
  TransactionDirection,
  TransactionType,
} from '@graphql/generated/graphql';
import { mapEnumStrict } from '../internal/mapEnumStrict';
import {
  ORDER_PAYMENT_STATUS_LABEL_IDS,
  ORDER_STATUS_LABEL_IDS,
  PLAYER_PRODUCT_ORDER_STATUS_LABEL_IDS,
  PLAYER_PRODUCT_STATUS_LABEL_IDS,
  PLAYER_TARIFF_STATUS_LABEL_IDS,
} from '../internal/status';
import { PAYMENT_METHOD_LABEL_IDS } from '../internal/paymentMethod';
import { TOP_UP_SOURCE_LABEL_IDS } from '../internal/topUpSource';
import {
  PURCHASE_CHANNEL_LABEL_IDS,
  getPurchaseChannelIcon as getPurchaseChannelIconInternal,
} from '../internal/purchaseChannel';
import {
  SESSION_STATUS_LABEL_IDS,
  SESSION_STATUS_META,
  getSessionColor as getSessionColorInternal,
} from '../internal/sessionStatus';
import {
  DEVICE_TYPE_LABEL_IDS,
  getDeviceTypeIcon as getDeviceTypeIconInternal,
  getDeviceTypeIconComponent as getDeviceTypeIconComponentInternal,
} from '../internal/deviceType';
import {
  TRANSACTION_TYPE_LABEL_IDS,
  getTransactionTypeIcon as getTransactionTypeIconInternal,
} from '../internal/transactionType';
import { TRANSACTION_DIRECTION_LABEL_IDS } from '../internal/transactionDirection';
import { TRANSACTION_SUBJECT_LABEL_IDS } from '../internal/transactionSubject';
import {
  getFieldsForType as getTransactionFieldsForTypeInternal,
  getFieldsForTypeInTag as getTransactionFieldsForTypeInTagInternal,
  type TransactionFieldKey,
} from '../internal/transactionFields';
import { ACCOUNT_TYPE_LABEL_IDS } from '../internal/accountType';
import { CASHBOX_ADAPTER_LABEL_IDS } from '../internal/cashboxAdapter';
import { CLUB_FEATURE_LABEL_IDS } from '../internal/clubFeature';
import { EXPIRATION_RULE_TYPE_LABEL_IDS } from '../internal/expirationRuleType';
import { PAYMENT_PROVIDER_CODE_LABEL_IDS } from '../internal/paymentProviderCode';
import { TIME_UNIT_LABEL_IDS } from '../internal/timeUnit';
import { SYSTEM_USER_ROLE_LABEL_IDS } from '../internal/systemUserRole';

export type SupportedEnumObject =
  | typeof PurchaseChannel
  | typeof PaymentMethod
  | typeof PaymentProviderCode
  | typeof DeviceType
  | typeof TopUpSource
  | typeof OrderStatus
  | typeof OrderPaymentStatus
  | typeof PlayerProductStatus
  | typeof PlayerTariffStatus
  | typeof PlayerProductOrderStatus
  | typeof SessionStatus
  | typeof TransactionType
  | typeof TransactionDirection
  | typeof ChargeSubject
  | typeof AccountType
  | typeof CashboxAdapter
  | typeof ClubFeature
  | typeof ExpirationRuleType
  | typeof TimeUnit
  | typeof SystemUserRole;

export type EnumValue<TEnumObject> = TEnumObject extends typeof PurchaseChannel
  ? PurchaseChannel
  : TEnumObject extends typeof PaymentMethod
    ? PaymentMethod
    : TEnumObject extends typeof PaymentProviderCode
      ? PaymentProviderCode
      : TEnumObject extends typeof TopUpSource
        ? TopUpSource
        : TEnumObject extends typeof DeviceType
        ? DeviceType
        : TEnumObject extends typeof OrderStatus
          ? OrderStatus
          : TEnumObject extends typeof OrderPaymentStatus
            ? OrderPaymentStatus
            : TEnumObject extends typeof PlayerProductStatus
              ? PlayerProductStatus
              : TEnumObject extends typeof PlayerTariffStatus
                ? PlayerTariffStatus
                : TEnumObject extends typeof PlayerProductOrderStatus
                  ? PlayerProductOrderStatus
                  : TEnumObject extends typeof SessionStatus
                    ? SessionStatus
                    : TEnumObject extends typeof TransactionType
                      ? TransactionType
                      : TEnumObject extends typeof TransactionDirection
                        ? TransactionDirection
                        : TEnumObject extends typeof ChargeSubject
                          ? ChargeSubject
                          : TEnumObject extends typeof AccountType
                            ? AccountType.Gaming | AccountType.Bonus
                            : TEnumObject extends typeof CashboxAdapter
                              ? CashboxAdapter
                              : TEnumObject extends typeof ClubFeature
                                ? ClubFeature
                                : TEnumObject extends typeof ExpirationRuleType
                                  ? ExpirationRuleType
                                  : TEnumObject extends typeof TimeUnit
                                    ? TimeUnit
                                    : TEnumObject extends typeof SystemUserRole
                                      ? SystemUserRole
                                      : never;

export function getEnumLabelKey<TEnumObject extends SupportedEnumObject>(
  enumObject: TEnumObject,
  value: EnumValue<TEnumObject>
): MessageKey {
  if (enumObject === OrderStatus)
    return mapEnumStrict(ORDER_STATUS_LABEL_IDS, value as OrderStatus);
  if (enumObject === OrderPaymentStatus)
    return mapEnumStrict(ORDER_PAYMENT_STATUS_LABEL_IDS, value as OrderPaymentStatus);
  if (enumObject === PlayerProductStatus)
    return mapEnumStrict(PLAYER_PRODUCT_STATUS_LABEL_IDS, value as PlayerProductStatus);
  if (enumObject === PlayerTariffStatus)
    return mapEnumStrict(PLAYER_TARIFF_STATUS_LABEL_IDS, value as PlayerTariffStatus);
  if (enumObject === PlayerProductOrderStatus)
    return mapEnumStrict(PLAYER_PRODUCT_ORDER_STATUS_LABEL_IDS, value as PlayerProductOrderStatus);

  if (enumObject === PurchaseChannel)
    return mapEnumStrict(PURCHASE_CHANNEL_LABEL_IDS, value as PurchaseChannel);
  if (enumObject === PaymentMethod)
    return mapEnumStrict(PAYMENT_METHOD_LABEL_IDS, value as PaymentMethod);
  if (enumObject === TopUpSource)
    return mapEnumStrict(TOP_UP_SOURCE_LABEL_IDS, value as TopUpSource);
  if (enumObject === PaymentProviderCode)
    return mapEnumStrict(PAYMENT_PROVIDER_CODE_LABEL_IDS, value as PaymentProviderCode);
  if (enumObject === DeviceType) return mapEnumStrict(DEVICE_TYPE_LABEL_IDS, value as DeviceType);
  if (enumObject === SessionStatus)
    return mapEnumStrict(SESSION_STATUS_LABEL_IDS, value as SessionStatus);
  if (enumObject === TransactionType)
    return mapEnumStrict(TRANSACTION_TYPE_LABEL_IDS, value as TransactionType);
  if (enumObject === TransactionDirection)
    return mapEnumStrict(TRANSACTION_DIRECTION_LABEL_IDS, value as TransactionDirection);
  if (enumObject === ChargeSubject)
    return mapEnumStrict(TRANSACTION_SUBJECT_LABEL_IDS, value as ChargeSubject);
  if (enumObject === AccountType)
    return mapEnumStrict(ACCOUNT_TYPE_LABEL_IDS, value as AccountType.Gaming | AccountType.Bonus);
  if (enumObject === CashboxAdapter)
    return mapEnumStrict(CASHBOX_ADAPTER_LABEL_IDS, value as CashboxAdapter);
  if (enumObject === ClubFeature)
    return mapEnumStrict(CLUB_FEATURE_LABEL_IDS, value as ClubFeature);
  if (enumObject === ExpirationRuleType)
    return mapEnumStrict(EXPIRATION_RULE_TYPE_LABEL_IDS, value as ExpirationRuleType);
  if (enumObject === TimeUnit) return mapEnumStrict(TIME_UNIT_LABEL_IDS, value as TimeUnit);
  if (enumObject === SystemUserRole)
    return mapEnumStrict(SYSTEM_USER_ROLE_LABEL_IDS, value as SystemUserRole);

  throw new Error('Unsupported enum passed to formatEnum');
}

export function formatEnumLabel<TEnumObject extends SupportedEnumObject>(
  intl: IntlShape,
  enumObject: TEnumObject,
  value: EnumValue<TEnumObject> | null | undefined,
  fallback: string = '—'
): string {
  if (value === null || value === undefined) return fallback;
  const id = getEnumLabelKey(enumObject, value);

  return intl.formatMessage({ id });
}

export function getEnumOptions<TEnumObject extends SupportedEnumObject>(
  intl: IntlShape,
  enumObject: TEnumObject
): Array<{ value: EnumValue<TEnumObject>; label: string; labelKey: MessageKey }> {
  // Special handling for AccountType - only Gaming and Bonus are supported for UI
  if (enumObject === AccountType) {
    return ([AccountType.Gaming, AccountType.Bonus] as const).map((v) => {
      const labelKey = getEnumLabelKey(enumObject, v as EnumValue<TEnumObject>);

      return {
        value: v as EnumValue<TEnumObject>,
        labelKey,
        label: intl.formatMessage({ id: labelKey }),
      };
    });
  }

  return Object.values(enumObject as unknown as Record<string, EnumValue<TEnumObject>>).map((v) => {
    const labelKey = getEnumLabelKey(enumObject, v);

    return {
      value: v,
      labelKey,
      label: intl.formatMessage({ id: labelKey }),
    };
  });
}

export function uniqueEnumValues<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

/**
 * Optional enum meta helpers (kept here so feature code doesn't import `internal/*`)
 */
export function getEnumIcon<TEnumObject extends SupportedEnumObject>(
  enumObject: TEnumObject,
  value: EnumValue<TEnumObject>
): LucideIcon | null {
  if (enumObject === PurchaseChannel)
    return getPurchaseChannelIconInternal(value as PurchaseChannel);
  if (enumObject === TransactionType)
    return getTransactionTypeIconInternal(value as TransactionType);

  return null;
}

export function getDeviceTypeIconElement(
  type: DeviceType | null | undefined,
  size: number = 16,
  className?: string
): ReactElement | null {
  return getDeviceTypeIconInternal(type, size, className);
}

export function getDeviceTypeIconComponent(type: DeviceType): LucideIcon {
  return getDeviceTypeIconComponentInternal(type);
}

export function getSessionColor(status: SessionStatus): string {
  return getSessionColorInternal(status);
}

export { SESSION_STATUS_META };

export function getTransactionFieldsForType(type: TransactionType | null): TransactionFieldKey[] {
  return getTransactionFieldsForTypeInternal(type);
}

export function getTransactionFieldsForTypeInTag(
  type: TransactionType | null
): TransactionFieldKey[] {
  return getTransactionFieldsForTypeInTagInternal(type);
}
