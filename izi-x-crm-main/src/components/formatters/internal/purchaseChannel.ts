import type { IntlShape } from 'react-intl';
import { PurchaseChannel } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { Smartphone, Layout, Star, Monitor } from 'lucide-react';
import { mapEnumStrict } from './mapEnumStrict';

export const PURCHASE_CHANNEL_LABEL_IDS = {
  [PurchaseChannel.ClubCard]: 'formatters.purchaseChannel.clubCard',
  [PurchaseChannel.Crm]: 'formatters.purchaseChannel.crm',
  [PurchaseChannel.Mobile]: 'formatters.purchaseChannel.mobile',
  [PurchaseChannel.Widget]: 'formatters.purchaseChannel.widget',
} satisfies Record<PurchaseChannel, MessageKey>;
export function getPurchaseChannelMessageKey(channel: PurchaseChannel): MessageKey {
  return mapEnumStrict(PURCHASE_CHANNEL_LABEL_IDS, channel);
}

export function formatPurchaseChannelLabel(intl: IntlShape, channel: PurchaseChannel): string {
  const id = getPurchaseChannelMessageKey(channel);

  return intl.formatMessage({ id });
}

export function getPurchaseChannelIcon(channel: PurchaseChannel): typeof Star {
  const icons: Record<PurchaseChannel, typeof Star> = {
    [PurchaseChannel.ClubCard]: Star,
    [PurchaseChannel.Crm]: Monitor,
    [PurchaseChannel.Mobile]: Smartphone,
    [PurchaseChannel.Widget]: Layout,
  };

  return mapEnumStrict(icons, channel);
}

export function getPurchaseChannelOptions(intl: IntlShape): Array<{
  value: PurchaseChannel;
  label: string;
  icon: typeof Star;
}> {
  return [
    PurchaseChannel.ClubCard,
    PurchaseChannel.Crm,
    PurchaseChannel.Mobile,
    PurchaseChannel.Widget,
  ].map((channel) => ({
    value: channel,
    label: formatPurchaseChannelLabel(intl, channel),
    icon: getPurchaseChannelIcon(channel),
  }));
}

export function uniquePurchaseChannels(channels: PurchaseChannel[]): PurchaseChannel[] {
  return Array.from(new Set(channels));
}
