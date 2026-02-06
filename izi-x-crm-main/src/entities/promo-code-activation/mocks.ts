import type { PromoCodeActivation } from './types';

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
