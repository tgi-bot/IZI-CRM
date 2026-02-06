import type { IntlShape } from 'react-intl';
import { ClubFeature } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const CLUB_FEATURE_LABEL_IDS: Record<ClubFeature, MessageKey> = {
  [ClubFeature.Chips]: 'clubs.features.Chips',
  [ClubFeature.Hookah]: 'clubs.features.Hookah',
  [ClubFeature.AlcoholDrinks]: 'clubs.features.AlcoholDrinks',
  [ClubFeature.EnergeticDrinks]: 'clubs.features.EnergeticDrinks',
} satisfies Record<ClubFeature, MessageKey>;
export function getClubFeatureMessageKey(feature: ClubFeature): MessageKey {
  return mapEnumStrict(CLUB_FEATURE_LABEL_IDS, feature);
}

export function formatClubFeatureLabel(
  intl: IntlShape,
  feature: ClubFeature,
  _source?: string
): string {
  const id = getClubFeatureMessageKey(feature);

  return intl.formatMessage({ id });
}
