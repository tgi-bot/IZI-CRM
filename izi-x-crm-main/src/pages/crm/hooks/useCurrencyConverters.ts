import { useMemo } from 'react';
import type { Amount } from '@graphql/generated/graphql';
import { useCurrentClub } from '.';
import { formatCurrencyText } from '@/src/components';

const CURRENCY_DIGITS: Record<number, number> = { 1: 0, 100: 2, 1000: 3 };

/**
 * Currency helpers for values coming from API (minor units) + formatting helpers.
 */
export function useCurrencyConverters(): {
  convertMinorToMajor: (amount: Amount | null | undefined) => number;
  formatMinor: (amount: Amount | null | undefined) => string;
  formatMajor: (value: number) => string;
} {
  const { club } = useCurrentClub();
  const currency = club.currency;
  const currencyMultiplier = club.currencyMultiplier;

  if (!currency) {
    throw new Error('useCurrencyConverters: club.currency is null');
  }

  if (!currencyMultiplier) {
    throw new Error('useCurrencyConverters: club.currencyMultiplier is null');
  }

  if (!(currencyMultiplier in CURRENCY_DIGITS)) {
    throw new Error(`useCurrencyConverters: Unexpected currencyMultiplier: ${currencyMultiplier}`);
  }

  const digits = CURRENCY_DIGITS[currencyMultiplier];

  return useMemo(() => {
    const convertMinorToMajor = (amount: Amount | null | undefined): number => {
      if (!amount) throw new Error('useCurrencyConverters: amount cannot be null or undefined');

      let minor: number;

      try {
        const rawMinor = amount.minor;

        if (typeof rawMinor === 'number') {
          minor = rawMinor;
        } else if (typeof rawMinor === 'bigint') {
          minor = Number(rawMinor.toString());
        } else {
          minor = Number(String(rawMinor));
        }
      } catch {
        throw new Error('useCurrencyConverters: amount.minor is not a valid number');
      }

      if (!Number.isFinite(minor)) {
        throw new Error('useCurrencyConverters: amount.minor is not a finite number');
      }

      return Number((minor / currencyMultiplier).toFixed(digits));
    };

    const formatMinor = (amount: Amount | null | undefined): string =>
      formatCurrencyText(convertMinorToMajor(amount), currency);

    const formatMajor = (value: number): string => formatCurrencyText(value, currency);

    return { convertMinorToMajor, formatMinor, formatMajor };
  }, [currency, currencyMultiplier, digits]);
}
