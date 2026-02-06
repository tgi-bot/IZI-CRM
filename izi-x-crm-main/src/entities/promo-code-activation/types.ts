export interface PromoCodeActivation {
  id: string;
  activatedAt: number;
  clientId: string;
  clientName: string;
  promoCodeId: string;
  promoCode: string;
  bonusAmount: number;
}
