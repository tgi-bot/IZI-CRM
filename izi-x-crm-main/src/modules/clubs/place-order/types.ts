export enum CatalogItemType {
  Product = 'product',
  Combo = 'combo',
  Tariff = 'tariff',
}
export interface CartItem {
  productId?: string;
  comboId?: string;
  tariffId?: string;
  quantity: number;
  comment?: string;
  usagePolicyId?: string;
  zoneId?: string;
  purchaseMultiplier?: number;
}
export interface PlaceOrderFormState {
  clientId?: string;
  items: CartItem[];
  comment?: string;
}
export type BookingMode = 'playNow' | 'chooseTime';
export interface SessionBookingFormState {
  bookingMode: BookingMode;
  deviceId: string | null;
  /**
   * ISO string (DateTime) in local timezone context via dayjs; serialized as ISO for API.
   * For playNow this is computed on submit.
   */
  startAtIso: string | null;
  durationMinutes: number;
}
export interface SessionBookingDevice {
  id: string;
  name: string;
  zoneId?: string | null;
  type: string;
}
export interface SessionBookingZone {
  id: string;
  name: string;
}
