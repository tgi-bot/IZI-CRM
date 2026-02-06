import type { PurchaseChannel } from '@graphql/generated/graphql';
import type { ComboFormValidationErrors } from './utils/validateComboForm';

export type Mode = 'create' | 'edit';
export type ComboTariffItem = {
  tariffId: string;
  quantity: number;
  usagePolicyId: string;
  zoneId: string;
  purchaseMultiplier: number;
  hasTotalPlayTime?: boolean;
};
export type ComboProductItem = {
  productId: string;
  quantity: number;
};
export type ComboFormState = {
  name: string;
  description: string;
  price: number;
  maxBonusPercent: number;
  saleStartDate: string | null;
  saleEndDate: string | null;
  imageMediaId: string | null;
  imageUrl: string | null;
  purchaseChannels: PurchaseChannel[];
  tariffs: ComboTariffItem[];
  products: ComboProductItem[];
  errors: ComboFormValidationErrors;
};
export const INITIAL_FORM_STATE: ComboFormState = {
  name: '',
  description: '',
  price: 0,
  maxBonusPercent: 0,
  saleStartDate: null,
  saleEndDate: null,
  imageMediaId: null,
  imageUrl: null,
  purchaseChannels: [],
  tariffs: [],
  products: [],
  errors: {},
};
