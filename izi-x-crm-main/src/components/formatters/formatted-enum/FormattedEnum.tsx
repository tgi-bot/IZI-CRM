import React from 'react';
import { useIntl } from 'react-intl';
import { Tag } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
import type { SupportedEnumObject, EnumValue } from './formatEnum';
import { getEnumLabelKey } from './formatEnum';
import {
  OrderPaymentStatus,
  OrderStatus,
  PlayerProductOrderStatus,
  PlayerProductStatus,
  PlayerTariffStatus,
  SessionStatus,
} from '@graphql/generated/graphql';
import {
  formatGraphQLOrderPaymentStatus,
  formatGraphQLOrderStatus,
  formatGraphQLPlayerProductOrderStatus,
  formatGraphQLPlayerProductStatus,
  formatGraphQLPlayerTariffStatus,
} from '../internal/status';
import { SESSION_STATUS_META } from '../internal/sessionStatus';

export interface FormattedEnumProps<TEnumObject extends SupportedEnumObject> {
  enum: TEnumObject;
  value: EnumValue<TEnumObject> | null | undefined;
  fallback?: React.ReactNode;
  /**
   * Override render. Defaults are opinionated per enum:
   * - statuses -> <Tag style=...>label</Tag>
   * - everything else -> plain label
   */
  render?: (params: {
    value: EnumValue<TEnumObject>;
    label: string;
    labelKey: MessageKey;
  }) => React.ReactNode;
}

function renderDefault(
  enumObject: SupportedEnumObject,
  value: unknown,
  intl: ReturnType<typeof useIntl>
) {
  if (enumObject === OrderStatus) {
    const { label, style } = formatGraphQLOrderStatus(value as OrderStatus, intl);
    const labelKey = getEnumLabelKey(enumObject, value as never);

    return {
      node: (
        <Tag variant="outlined" className="text-[10px]" style={style}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  if (enumObject === OrderPaymentStatus) {
    const { label, style } = formatGraphQLOrderPaymentStatus(value as OrderPaymentStatus, intl);
    const labelKey = getEnumLabelKey(enumObject, value as never);

    return {
      node: (
        <Tag variant="outlined" className="text-[10px]" style={style}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  if (enumObject === PlayerProductStatus) {
    const { label, style } = formatGraphQLPlayerProductStatus(value as PlayerProductStatus, intl);
    const labelKey = getEnumLabelKey(enumObject, value as never);

    return {
      node: (
        <Tag variant="outlined" className="text-[10px]" style={style}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  if (enumObject === PlayerTariffStatus) {
    const { label, style } = formatGraphQLPlayerTariffStatus(value as PlayerTariffStatus, intl);
    const labelKey = getEnumLabelKey(enumObject, value as never);

    return {
      node: (
        <Tag variant="outlined" className="text-[10px]" style={style}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  if (enumObject === PlayerProductOrderStatus) {
    const { label, style } = formatGraphQLPlayerProductOrderStatus(
      value as PlayerProductOrderStatus,
      intl
    );
    const labelKey = getEnumLabelKey(enumObject, value as never);

    return {
      node: (
        <Tag variant="outlined" className="text-[10px]" style={style}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  if (enumObject === SessionStatus) {
    const labelKey = getEnumLabelKey(enumObject, value as never);
    const label = intl.formatMessage({ id: labelKey });
    const meta = SESSION_STATUS_META[value as SessionStatus];

    return {
      node: (
        <Tag variant="outlined" className={`text-[10px] ${meta.className}`}>
          {label}
        </Tag>
      ),
      label,
      labelKey,
    };
  }

  // Generic enum render: label from i18n key
  const labelKey = getEnumLabelKey(enumObject, value as never);
  const label = intl.formatMessage({ id: labelKey });

  return { node: label, label, labelKey };

  throw new Error('Unsupported enum passed to <FormattedEnum />');
}

export function FormattedEnum<TEnumObject extends SupportedEnumObject>({
  enum: enumObject,
  value,
  fallback = '—',
  render,
}: FormattedEnumProps<TEnumObject>) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;

  const resolved = renderDefault(enumObject, value, intl);
  const node = render
    ? render({
        value: value as EnumValue<TEnumObject>,
        label: resolved.label,
        labelKey: resolved.labelKey,
      })
    : resolved.node;

  return <>{node}</>;
}
