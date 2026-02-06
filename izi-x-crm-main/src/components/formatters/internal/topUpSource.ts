import { TopUpSource } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const TOP_UP_SOURCE_LABEL_IDS: Record<TopUpSource, MessageKey> = {
  [TopUpSource.Cash]: 'formatters.topUpSource.cash',
  [TopUpSource.PosTerminal]: 'formatters.topUpSource.posTerminal',
  [TopUpSource.Acquiring]: 'formatters.topUpSource.acquiring',
};

export function getTopUpSourceMessageKey(source: TopUpSource): MessageKey {
  return mapEnumStrict(TOP_UP_SOURCE_LABEL_IDS, source);
}
