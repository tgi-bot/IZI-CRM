export const UNKNOWN_GUEST_VALUE = '__unknown_guest__';
export const CREATE_CLIENT_VALUE = '__create_client__';

export interface ClientSelectOption {
  label: string;
  value: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
  gamingBalanceMinor?: number;
  bonusBalanceMinor?: number;
}
