import type { PromoCode } from './types';

interface PromoCodeActivation {
  id: string;
  activatedAt: number;
  clientId: string;
  clientName: string;
  promoCodeId: string;
  promoCode: string;
  bonusAmount: number;
}

/**
 * Mock promo codes data
 */
export const MOCK_PROMO_CODES: PromoCode[] = [
  {
    id: 'promo-1',
    code: 'WELCOME2024',
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 500,
    clubIds: null, // all clubs
    validFrom: null,
    validUntil: null,
    usedCount: 45,
    maxUses: null, // unlimited
  },
  {
    id: 'promo-2',
    code: 'SUMMER50',
    createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000, // 15 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 1000,
    clubIds: ['club-1', 'club-2', 'club-3'],
    validFrom: Date.now() - 10 * 24 * 60 * 60 * 1000, // 10 days ago
    validUntil: Date.now() + 20 * 24 * 60 * 60 * 1000, // 20 days from now
    usedCount: 12,
    maxUses: 50,
  },
  {
    id: 'promo-3',
    code: 'NEWYEAR2024',
    createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
    isActive: false,
    isArchived: true,
    bonusAmount: 2000,
    clubIds: null, // all clubs
    validFrom: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
    validUntil: Date.now() - 20 * 24 * 60 * 60 * 1000, // 20 days ago (expired)
    usedCount: 100,
    maxUses: 100,
  },
  {
    id: 'promo-4',
    code: 'FIRST100',
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000, // 5 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 750,
    clubIds: ['club-1'],
    validFrom: Date.now() - 5 * 24 * 60 * 60 * 1000, // 5 days ago
    validUntil: null, // no end date
    usedCount: 23,
    maxUses: 100,
  },
  {
    id: 'promo-5',
    code: 'VIP2024',
    createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000, // 90 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 1500,
    clubIds: ['club-2', 'club-4', 'club-5'],
    validFrom: null, // no start date
    validUntil: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days from now
    usedCount: 8,
    maxUses: null, // unlimited
  },
  {
    id: 'promo-6',
    code: 'FLASH500',
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 500,
    clubIds: null, // all clubs
    validFrom: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago
    validUntil: Date.now() + 5 * 24 * 60 * 60 * 1000, // 5 days from now
    usedCount: 0,
    maxUses: 20,
  },
  {
    id: 'promo-7',
    code: 'BIRTHDAY',
    createdAt: Date.now() - 120 * 24 * 60 * 60 * 1000, // 120 days ago
    isActive: true,
    isArchived: true,
    bonusAmount: 300,
    clubIds: ['club-1', 'club-3'],
    validFrom: null,
    validUntil: null,
    usedCount: 156,
    maxUses: null, // unlimited
  },
  {
    id: 'promo-8',
    code: 'TEST2024',
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1 day ago
    isActive: false,
    isArchived: false,
    bonusAmount: 100,
    clubIds: ['club-1'],
    validFrom: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1 day ago
    validUntil: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
    usedCount: 5,
    maxUses: 10,
  },
  {
    id: 'promo-9',
    code: 'PREMIUM',
    createdAt: Date.now() - 45 * 24 * 60 * 60 * 1000, // 45 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 2500,
    clubIds: null, // all clubs
    validFrom: Date.now() - 45 * 24 * 60 * 60 * 1000, // 45 days ago
    validUntil: Date.now() + 15 * 24 * 60 * 60 * 1000, // 15 days from now
    usedCount: 34,
    maxUses: 50,
  },
  {
    id: 'promo-10',
    code: 'EARLYBIRD',
    createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7 days ago
    isActive: true,
    isArchived: false,
    bonusAmount: 800,
    clubIds: ['club-2'],
    validFrom: Date.now() + 3 * 24 * 60 * 60 * 1000, // 3 days from now (future start)
    validUntil: Date.now() + 60 * 24 * 60 * 60 * 1000, // 60 days from now
    usedCount: 0,
    maxUses: 25,
  },
];
/**
 * Mock promo code activations data
 */
export const MOCK_PROMO_CODE_ACTIVATIONS: PromoCodeActivation[] = [
  {
    id: 'activation-1',
    activatedAt: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
    clientId: 'client-1',
    clientName: 'Иван Петров',
    promoCodeId: 'promo-1',
    promoCode: 'WELCOME2024',
    bonusAmount: 500,
  },
  {
    id: 'activation-2',
    activatedAt: Date.now() - 5 * 60 * 60 * 1000, // 5 hours ago
    clientId: 'client-2',
    clientName: 'Мария Сидорова',
    promoCodeId: 'promo-1',
    promoCode: 'WELCOME2024',
    bonusAmount: 500,
  },
  {
    id: 'activation-3',
    activatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1 day ago
    clientId: 'client-3',
    clientName: 'Алексей Иванов',
    promoCodeId: 'promo-2',
    promoCode: 'SUMMER50',
    bonusAmount: 1000,
  },
  {
    id: 'activation-4',
    activatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000 - 2 * 60 * 60 * 1000, // 1 day 2 hours ago
    clientId: 'client-4',
    clientName: 'Елена Козлова',
    promoCodeId: 'promo-2',
    promoCode: 'SUMMER50',
    bonusAmount: 1000,
  },
  {
    id: 'activation-5',
    activatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago
    clientId: 'client-5',
    clientName: 'Дмитрий Смирнов',
    promoCodeId: 'promo-4',
    promoCode: 'FIRST100',
    bonusAmount: 750,
  },
  {
    id: 'activation-6',
    activatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000, // 3 days ago
    clientId: 'client-6',
    clientName: 'Ольга Волкова',
    promoCodeId: 'promo-4',
    promoCode: 'FIRST100',
    bonusAmount: 750,
  },
  {
    id: 'activation-7',
    activatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000 - 3 * 60 * 60 * 1000, // 3 days 3 hours ago
    clientId: 'client-7',
    clientName: 'Сергей Новиков',
    promoCodeId: 'promo-5',
    promoCode: 'VIP2024',
    bonusAmount: 1500,
  },
  {
    id: 'activation-8',
    activatedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, // 5 days ago
    clientId: 'client-8',
    clientName: 'Анна Морозова',
    promoCodeId: 'promo-7',
    promoCode: 'BIRTHDAY',
    bonusAmount: 300,
  },
  {
    id: 'activation-9',
    activatedAt: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7 days ago
    clientId: 'client-9',
    clientName: 'Павел Лебедев',
    promoCodeId: 'promo-9',
    promoCode: 'PREMIUM',
    bonusAmount: 2500,
  },
  {
    id: 'activation-10',
    activatedAt: Date.now() - 7 * 24 * 60 * 60 * 1000 - 1 * 60 * 60 * 1000, // 7 days 1 hour ago
    clientId: 'client-10',
    clientName: 'Татьяна Соколова',
    promoCodeId: 'promo-9',
    promoCode: 'PREMIUM',
    bonusAmount: 2500,
  },
  {
    id: 'activation-11',
    activatedAt: Date.now() - 10 * 24 * 60 * 60 * 1000, // 10 days ago
    clientId: 'client-11',
    clientName: 'Николай Орлов',
    promoCodeId: 'promo-3',
    promoCode: 'NEWYEAR2024',
    bonusAmount: 2000,
  },
  {
    id: 'activation-12',
    activatedAt: Date.now() - 12 * 24 * 60 * 60 * 1000, // 12 days ago
    clientId: 'client-12',
    clientName: 'Юлия Романова',
    promoCodeId: 'promo-3',
    promoCode: 'NEWYEAR2024',
    bonusAmount: 2000,
  },
  {
    id: 'activation-13',
    activatedAt: Date.now() - 15 * 24 * 60 * 60 * 1000, // 15 days ago
    clientId: 'client-13',
    clientName: 'Владимир Кузнецов',
    promoCodeId: 'promo-7',
    promoCode: 'BIRTHDAY',
    bonusAmount: 300,
  },
  {
    id: 'activation-14',
    activatedAt: Date.now() - 20 * 24 * 60 * 60 * 1000, // 20 days ago
    clientId: 'client-14',
    clientName: 'Наталья Федорова',
    promoCodeId: 'promo-1',
    promoCode: 'WELCOME2024',
    bonusAmount: 500,
  },
  {
    id: 'activation-15',
    activatedAt: Date.now() - 25 * 24 * 60 * 60 * 1000, // 25 days ago
    clientId: 'client-15',
    clientName: 'Андрей Михайлов',
    promoCodeId: 'promo-1',
    promoCode: 'WELCOME2024',
    bonusAmount: 500,
  },
];
