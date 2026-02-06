import type {
  OrganizationPaymentProviderFieldsFragment,
  OrganizationCashboxProviderFieldsFragment,
} from '@graphql/generated/graphql';

export type ProviderType = 'payment' | 'cashbox';
export type Provider =
  | { type: 'payment'; data: OrganizationPaymentProviderFieldsFragment }
  | { type: 'cashbox'; data: OrganizationCashboxProviderFieldsFragment };
