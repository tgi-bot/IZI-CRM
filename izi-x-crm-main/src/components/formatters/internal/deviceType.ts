import React, { createElement } from 'react';
import type { ReactElement } from 'react';
import type { IntlShape } from 'react-intl';
import { DeviceType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';
import { Monitor, type LucideIcon } from 'lucide-react';

export const DEVICE_TYPE_LABEL_IDS: Record<DeviceType, MessageKey> = {
  [DeviceType.Pc]: 'formatters.deviceType.pc',
} satisfies Record<DeviceType, MessageKey>;
export const DEVICE_TYPE_ICONS: Record<DeviceType, LucideIcon> = {
  [DeviceType.Pc]: Monitor,
} satisfies Record<DeviceType, LucideIcon>;
export const DEVICE_TYPE_ICON_COLORS: Record<DeviceType, string> = {
  [DeviceType.Pc]: 'text-blue-500',
} satisfies Record<DeviceType, string>;
export function getDeviceTypeMessageKey(type: DeviceType): MessageKey {
  return mapEnumStrict(DEVICE_TYPE_LABEL_IDS, type);
}

export function formatDeviceTypeLabel(intl: IntlShape, type: DeviceType): string {
  const id = getDeviceTypeMessageKey(type);

  return intl.formatMessage({ id });
}

export function getDeviceTypeOptions(intl: IntlShape): Array<{ value: DeviceType; label: string }> {
  return Object.values(DeviceType).map((type) => ({
    value: type,
    label: formatDeviceTypeLabel(intl, type),
  }));
}

/**
 * Get device type icon component
 * @param type - Device type
 * @returns Lucide icon component
 */
export function getDeviceTypeIconComponent(type: DeviceType): LucideIcon {
  return mapEnumStrict(DEVICE_TYPE_ICONS, type);
}

/**
 * Get device type icon color class
 * @param type - Device type
 * @returns Tailwind color class
 */
export function getDeviceTypeIconColor(type: DeviceType): string {
  return mapEnumStrict(DEVICE_TYPE_ICON_COLORS, type);
}

/**
 * Get device type icon as React element
 * @param type - Device type (can be null/undefined)
 * @param size - Icon size (default: 16)
 * @param className - Additional CSS classes
 * @returns React element with icon or null
 */
export function getDeviceTypeIcon(
  type: DeviceType | null | undefined,
  size: number = 16,
  className?: string
): ReactElement | null {
  if (!type) return null;

  const IconComponent = getDeviceTypeIconComponent(type);
  const colorClass = getDeviceTypeIconColor(type);
  const combinedClassName = className ? `${colorClass} ${className}` : colorClass;

  return createElement(IconComponent, { size, className: combinedClassName });
}
