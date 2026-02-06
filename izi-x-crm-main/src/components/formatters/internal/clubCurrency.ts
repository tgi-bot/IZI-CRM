import { SupportedCurrency } from '@graphql/generated/graphql';
import { mapEnumStrict } from './mapEnumStrict';

/**
 * Maps country code (ISO 3166-1 alpha-2) to SupportedCurrency.
 * Used to determine club currency by country code.
 */
export const COUNTRY_TO_CURRENCY: Record<string, SupportedCurrency> = {
  AF: SupportedCurrency.Usd,
  AL: SupportedCurrency.Eur,
  DZ: SupportedCurrency.Usd,
  AD: SupportedCurrency.Eur,
  AO: SupportedCurrency.Usd,
  AR: SupportedCurrency.Usd,
  AM: SupportedCurrency.Usd,
  AU: SupportedCurrency.Aud,
  AT: SupportedCurrency.Eur,
  AZ: SupportedCurrency.Usd,
  BH: SupportedCurrency.Bhd,
  BD: SupportedCurrency.Usd,
  BY: SupportedCurrency.Rub,
  BE: SupportedCurrency.Eur,
  BO: SupportedCurrency.Usd,
  BR: SupportedCurrency.Brl,
  BG: SupportedCurrency.Eur,
  CA: SupportedCurrency.Cad,
  CH: SupportedCurrency.Chf,
  CL: SupportedCurrency.Usd,
  CN: SupportedCurrency.Cny,
  CO: SupportedCurrency.Usd,
  CR: SupportedCurrency.Usd,
  CU: SupportedCurrency.Usd,
  CY: SupportedCurrency.Eur,
  CZ: SupportedCurrency.Czk,
  DE: SupportedCurrency.Eur,
  DK: SupportedCurrency.Dkk,
  DO: SupportedCurrency.Usd,
  EC: SupportedCurrency.Usd,
  EE: SupportedCurrency.Eur,
  EG: SupportedCurrency.Usd,
  ES: SupportedCurrency.Eur,
  ET: SupportedCurrency.Usd,
  FI: SupportedCurrency.Eur,
  FR: SupportedCurrency.Eur,
  GB: SupportedCurrency.Gbp,
  GE: SupportedCurrency.Usd,
  GR: SupportedCurrency.Eur,
  GT: SupportedCurrency.Usd,
  HK: SupportedCurrency.Hkd,
  HN: SupportedCurrency.Usd,
  HR: SupportedCurrency.Eur,
  HU: SupportedCurrency.Eur,
  ID: SupportedCurrency.Usd,
  IE: SupportedCurrency.Eur,
  IL: SupportedCurrency.Usd,
  IN: SupportedCurrency.Inr,
  IQ: SupportedCurrency.Usd,
  IR: SupportedCurrency.Usd,
  IS: SupportedCurrency.Usd,
  IT: SupportedCurrency.Eur,
  JP: SupportedCurrency.Jpy,
  JO: SupportedCurrency.Usd,
  KZ: SupportedCurrency.Rub,
  KE: SupportedCurrency.Usd,
  KR: SupportedCurrency.Krw,
  KW: SupportedCurrency.Kwd,
  LB: SupportedCurrency.Usd,
  LT: SupportedCurrency.Eur,
  LU: SupportedCurrency.Eur,
  LV: SupportedCurrency.Eur,
  MA: SupportedCurrency.Usd,
  MX: SupportedCurrency.Mxn,
  MY: SupportedCurrency.Usd,
  NL: SupportedCurrency.Eur,
  NO: SupportedCurrency.Nok,
  NZ: SupportedCurrency.Nzd,
  PE: SupportedCurrency.Usd,
  PH: SupportedCurrency.Usd,
  PL: SupportedCurrency.Pln,
  PT: SupportedCurrency.Eur,
  QA: SupportedCurrency.Usd,
  RO: SupportedCurrency.Eur,
  RU: SupportedCurrency.Rub,
  SA: SupportedCurrency.Usd,
  SE: SupportedCurrency.Sek,
  SG: SupportedCurrency.Sgd,
  SI: SupportedCurrency.Eur,
  SK: SupportedCurrency.Eur,
  TH: SupportedCurrency.Thb,
  TR: SupportedCurrency.Try,
  TN: SupportedCurrency.Usd,
  UA: SupportedCurrency.Uah,
  AE: SupportedCurrency.Aed,
  US: SupportedCurrency.Usd,
  UZ: SupportedCurrency.Usd,
  VN: SupportedCurrency.Vnd,
  ZA: SupportedCurrency.Zar,
  OW: SupportedCurrency.Usd,
} as const;

/**
 * Maps SupportedCurrency to currency symbol.
 * All currencies from SupportedCurrency enum must be present here.
 */
const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  [SupportedCurrency.Aed]: 'د.إ',
  [SupportedCurrency.Aud]: 'A$',
  [SupportedCurrency.Bhd]: '.د.ب',
  [SupportedCurrency.Brl]: 'R$',
  [SupportedCurrency.Cad]: 'C$',
  [SupportedCurrency.Chf]: 'CHF',
  [SupportedCurrency.Cny]: '¥',
  [SupportedCurrency.Czk]: 'Kč',
  [SupportedCurrency.Dkk]: 'kr',
  [SupportedCurrency.Eur]: '€',
  [SupportedCurrency.Gbp]: '£',
  [SupportedCurrency.Hkd]: 'HK$',
  [SupportedCurrency.Inr]: '₹',
  [SupportedCurrency.Jpy]: '¥',
  [SupportedCurrency.Krw]: '₩',
  [SupportedCurrency.Kwd]: 'د.ك',
  [SupportedCurrency.Mxn]: '$',
  [SupportedCurrency.Nok]: 'kr',
  [SupportedCurrency.Nzd]: 'NZ$',
  [SupportedCurrency.Omr]: '﷼',
  [SupportedCurrency.Pln]: 'zł',
  [SupportedCurrency.Rub]: '₽',
  [SupportedCurrency.Sek]: 'kr',
  [SupportedCurrency.Sgd]: 'S$',
  [SupportedCurrency.Thb]: '฿',
  [SupportedCurrency.Try]: '₺',
  [SupportedCurrency.Uah]: '₴',
  [SupportedCurrency.Usd]: '$',
  [SupportedCurrency.Vnd]: '₫',
  [SupportedCurrency.Zar]: 'R',
};

export function getCurrencyByCountryCode(countryCode: string): SupportedCurrency {
  return COUNTRY_TO_CURRENCY[countryCode] || SupportedCurrency.Usd;
}

export function getCurrencySymbol(currency: SupportedCurrency | string | null | undefined): string {
  if (!currency) return CURRENCY_SYMBOLS[SupportedCurrency.Rub];

  if (typeof currency === 'string') {
    const enumValue = Object.values(SupportedCurrency).find((v) => v === currency);

    if (enumValue) {
      return mapEnumStrict(CURRENCY_SYMBOLS, enumValue);
    }

    return currency;
  }

  return mapEnumStrict(CURRENCY_SYMBOLS, currency);
}

export function formatCurrency(
  amount: number,
  currency: SupportedCurrency | string | null | undefined = SupportedCurrency.Rub
): string {
  if (typeof amount !== 'number' || !isFinite(amount)) {
    return `${String(amount)} ${getCurrencySymbol(currency)}`;
  }

  try {
    return `${amount.toLocaleString('ru-RU')} ${getCurrencySymbol(currency)}`;
  } catch {
    return `${amount} ${getCurrencySymbol(currency)}`;
  }
}

export function getSupportedCurrencies(): SupportedCurrency[] {
  return Object.values(SupportedCurrency);
}
