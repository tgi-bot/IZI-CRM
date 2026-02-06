import { CashboxAdapter } from '@graphql/generated/graphql';
import type { CashboxFormatters } from '../types';
import { FiscalKKMCashbox } from './kkm-cashbox/FiscalKKMCashbox';
import { PrinterKKMCashbox } from './kkm-cashbox/PrinterKKMCashbox';
import { NoopCashbox } from './no-op-cashbox/NoopCashbox';
import type { CashboxProvider, CashboxUi } from './types';

export function resolveProvider(params: {
  adapter: CashboxAdapter | null;
  countryCode: string | null;
  deps: {
    currencyMultiplier: number;
    formatters: CashboxFormatters;
    ui: CashboxUi;
  };
}): CashboxProvider {
  if (!params.adapter) {
    return new NoopCashbox();
  }

  switch (params.adapter) {
    case CashboxAdapter.Printer: {
      const defaultCountryCode = 'AE';
      const requested = (params.countryCode ?? '').toUpperCase();
      const resolvedCountryCode =
        requested && PrinterKKMCashbox.supportedCountries.includes(requested)
          ? requested
          : defaultCountryCode;

      if (requested && resolvedCountryCode !== requested) {
        params.deps.ui.warn(
          `Cashbox country "${requested}" is not supported for adapter "${params.adapter}". Falling back to "${defaultCountryCode}".`
        );
      }

      return new PrinterKKMCashbox({
        currencyMultiplier: params.deps.currencyMultiplier,
        formatters: params.deps.formatters,
        countryCode: resolvedCountryCode,
      });
    }

    case CashboxAdapter.Kkm: {
      const defaultCountryCode = 'RU';
      const requested = (params.countryCode ?? '').toUpperCase();
      const resolvedCountryCode =
        requested && FiscalKKMCashbox.supportedCountries.includes(requested)
          ? requested
          : defaultCountryCode;

      if (requested && resolvedCountryCode !== requested) {
        params.deps.ui.warn(
          `Cashbox country "${requested}" is not supported for adapter "${params.adapter}". Falling back to "${defaultCountryCode}".`
        );
      }

      return new FiscalKKMCashbox({
        currencyMultiplier: params.deps.currencyMultiplier,
        formatters: params.deps.formatters,
        countryCode: resolvedCountryCode,
      });
    }

    default:
      return new NoopCashbox();
  }
}
