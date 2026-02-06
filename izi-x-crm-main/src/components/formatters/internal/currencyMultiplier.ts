import { SupportedCurrency } from '@graphql/generated/graphql';

/**
 * ISO 4217 minor units multiplier by currency code
 * Matches the backend CURRENCY_MULTIPLIERS
 */
const CURRENCY_MULTIPLIERS: Record<SupportedCurrency, number> = {
  RUB: 100,
  USD: 100,
  EUR: 100,
  GBP: 100,
  AED: 100,
  AUD: 100,
  BRL: 100,
  CAD: 100,
  CHF: 100,
  CNY: 100,
  CZK: 100,
  DKK: 100,
  HKD: 100,
  INR: 100,
  MXN: 100,
  NOK: 100,
  NZD: 100,
  PLN: 100,
  SEK: 100,
  SGD: 100,
  THB: 100,
  TRY: 100,
  UAH: 100,
  ZAR: 100,
  JPY: 1,
  KRW: 1,
  VND: 1,
  BHD: 1000,
  KWD: 1000,
  OMR: 1000,
};

/**
 * Get currency multiplier for a given currency code
 */
export function getCurrencyMultiplier(currency: string | null): number {
  if (!currency) return 100; // Default to 100 (most common)

  return CURRENCY_MULTIPLIERS[currency as SupportedCurrency] ?? 100;
}

/**
 * Extract minor units from Amount object
 */
export function extractMinor(
  amount: { minor?: number | bigint | null } | null | undefined
): number {
  const minor = amount?.minor;

  if (minor === null || minor === undefined) return 0;
  const value = typeof minor === 'bigint' ? Number(minor.toString()) : Number(minor);

  return Number.isFinite(value) ? value : 0;
}

/**
 * Convert minor units to major units
 */
export function minorToMajor(minor: number, currencyMultiplier: number): number {
  if (!Number.isFinite(minor) || !Number.isFinite(currencyMultiplier)) {
    return 0;
  }

  const digits = currencyMultiplier === 1 ? 0 : currencyMultiplier === 100 ? 2 : 3;
  const major = minor / currencyMultiplier;

  return Number(major.toFixed(digits));
}
