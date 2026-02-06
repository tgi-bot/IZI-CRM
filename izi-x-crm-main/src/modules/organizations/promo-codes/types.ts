/**
 * Promo code types
 */

export interface PromoCode {
  id: string;
  code: string;
  createdAt: number;
  isActive: boolean;
  isArchived: boolean;
  bonusAmount: number;
  clubIds: string[] | null; // null means "all clubs"
  validFrom: number | null; // null means no start date limit
  validUntil: number | null; // null means no end date limit
  usedCount: number;
  maxUses: number | null; // null means unlimited
}

export interface PromoCodeActivation {
  id: string;
  activatedAt: number;
  clientId: string;
  clientName: string;
  promoCodeId: string;
  promoCode: string;
  bonusAmount: number;
}
