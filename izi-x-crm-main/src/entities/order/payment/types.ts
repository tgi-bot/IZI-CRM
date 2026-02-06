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
