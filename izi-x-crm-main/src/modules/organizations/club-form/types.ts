import type { ClubFeature } from '@graphql/generated/graphql';
import { validateBasicFields } from './utils/validateBasicFields';

export enum ClubUpsertStep {
  DATA = 1,
  MEDIA = 2,
}
export type ClubDataFormState = {
  name: string;
  contactPhone: string;
  countryCode: string;
  city: string;
  address: string;
  addressHint: string;
  schedule: string;
  description: string;
  currency: string;
  timezone: string;
  coordinates?: { lat: number; lon: number };
  features: ClubFeature[];
  errors: ReturnType<typeof validateBasicFields>['errors'];
};
