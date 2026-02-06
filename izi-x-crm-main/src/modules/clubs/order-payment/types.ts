export interface OrderItem {
  id: string;
  type: 'tariff' | 'product' | 'combo';
  name: string;
  price: number;
  maxBonusPercent: number;
  playerComboId?: string;
  comboName?: string;
  quantity: number;
  image?: string;
  originalId: string;
  comment?: string;
}
export interface OrderPaymentState {
  items: OrderItem[];
  bonusAmounts: Record<string, number>;
  totalBonus: number;
  totalCash: number;
  maxTotalBonus: number;
}
export interface PaymentCalculation {
  itemId: string;
  price: number;
  maxBonus: number;
  bonus: number;
  cash: number;
}
