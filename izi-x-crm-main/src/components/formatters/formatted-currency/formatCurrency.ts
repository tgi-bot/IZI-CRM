import { SupportedCurrency } from '@graphql/generated/graphql';
import {
  formatCurrency as formatCurrencyInternal,
  getCurrencyByCountryCode as getCurrencyByCountryCodeInternal,
  getCurrencySymbol as getCurrencySymbolInternal,
  getSupportedCurrencies as getSupportedCurrenciesInternal,
} from '../internal/clubCurrency';
import {
  extractMinor as extractMinorInternal,
  getCurrencyMultiplier as getCurrencyMultiplierInternal,
  minorToMajor as minorToMajorInternal,
} from '../internal/currencyMultiplier';

export function getCurrencySymbol(currency: SupportedCurrency | string | null | undefined): string {
  return getCurrencySymbolInternal(currency);
}

export function getCurrencyByCountryCode(countryCode: string): SupportedCurrency {
  return getCurrencyByCountryCodeInternal(countryCode);
}

export function getSupportedCurrencies(): SupportedCurrency[] {
  return getSupportedCurrenciesInternal();
}

export function formatCurrencyText(
  amount: number,
  currency: SupportedCurrency | string | null | undefined = SupportedCurrency.Rub
): string {
  return formatCurrencyInternal(amount, currency);
}

export function getCurrencyMultiplier(currency: string | null): number {
  return getCurrencyMultiplierInternal(currency);
}

export function extractMinor(
  amount: { minor?: number | bigint | null } | null | undefined
): number {
  return extractMinorInternal(amount);
}

export function minorToMajor(minor: number, currencyMultiplier: number): number {
  return minorToMajorInternal(minor, currencyMultiplier);
}
