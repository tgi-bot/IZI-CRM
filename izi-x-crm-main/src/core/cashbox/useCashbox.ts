import * as React from 'react';
import type { ReactNode } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useFormatters } from '@/src/components/formatters';
import type { CashboxAdapter } from '@graphql/generated/graphql';
import { useMonitorHealthEffect } from './useMonitorHealthEffect';
import { Cashbox } from './providers/Cashbox';

export interface CashboxContextValue {
  cashbox: Cashbox;
}

const CashboxContext = React.createContext<CashboxContextValue | undefined>(undefined);

export function CashboxProvider({ children }: { children: ReactNode }): ReactNode {
  const clubCtx = useCurrentClub();
  const orgCtx = useCurrentOrganization();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const apolloClient = useApolloClient();
  const formatters = useFormatters();

  const adapter: CashboxAdapter | null = clubCtx.cashboxConfig?.adapter ?? null;
  const currencyMultiplier = clubCtx.club.currencyMultiplier ?? 100;

  const cashbox = React.useMemo(
    () =>
      new Cashbox({
        adapter,
        apolloClient,
        currencyMultiplier,
        formatters,
        intl,
        snackbar: { warning: snackbar.warning },
        club: {
          name: clubCtx.club.name,
          currency: clubCtx.club.currency ?? null,
          address: clubCtx.club.address ?? '',
        },
        organization: { name: orgCtx.organization.name },
        cashboxConfig: clubCtx.cashboxConfig ?? null,
      }),
    [
      adapter,
      apolloClient,
      currencyMultiplier,
      formatters,
      intl,
      snackbar.warning,
      clubCtx.club.name,
      clubCtx.club.currency,
      clubCtx.club.address,
      clubCtx.cashboxConfig,
      orgCtx.organization.name,
    ]
  );

  useMonitorHealthEffect(cashbox);

  const value = React.useMemo<CashboxContextValue>(() => ({ cashbox }), [cashbox]);

  return React.createElement(CashboxContext.Provider, { value }, children);
}

export function useCashbox() {
  const ctx = React.useContext(CashboxContext);

  if (!ctx) throw new Error('useCashbox must be used within CashboxProvider');

  return ctx;
}
