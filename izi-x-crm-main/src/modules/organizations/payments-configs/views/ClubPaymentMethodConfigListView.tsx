import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { CheckCircle2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { DataTable, type DataTableColumn } from '@/src/components';
import type {
  ClubBasicFieldsFragment,
  ClubPaymentMethodConfigFieldsFragment,
} from '@graphql/generated/graphql';
import {
  OrganizationPaymentProviderFieldsFragmentDoc,
  PaymentMethod,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface ClubPaymentMethodConfigListViewProps {
  clubs: ClubBasicFieldsFragment[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  configsByClub: Record<
    string,
    Record<PaymentMethod, ClubPaymentMethodConfigFieldsFragment | null>
  >;
  cashboxConfigsByClub: Record<string, { id: string; name: string } | null>;
  loading: boolean;
  onClubClick: (clubId: string) => void;
}
export function ClubPaymentMethodConfigListView(
  props: ClubPaymentMethodConfigListViewProps
): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<ClubBasicFieldsFragment>[] = [
    {
      key: 'name',
      label: t('paymentsConfigs.table.columns.club'),
      width: '240px',
      render: (_value, club) => {
        return <span className="text-sm font-semibold text-foreground">{club.name}</span>;
      },
    },
    {
      key: 'card',
      label: t('paymentsConfigs.table.columns.card'),
      width: '200px',
      render: (_value, club) => {
        const cardConfig = props.configsByClub[club.id]?.[PaymentMethod.Card];
        const providerName = cardConfig?.organizationPaymentProvider
          ? getFragmentData(
              OrganizationPaymentProviderFieldsFragmentDoc,
              cardConfig.organizationPaymentProvider
            ).name
          : null;

        return cardConfig ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-green-500" />
            <span className="text-sm text-muted-foreground">{providerName ?? '—'}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        );
      },
    },
    {
      key: 'applePay',
      label: t('paymentsConfigs.table.columns.applePay'),
      width: '200px',
      render: (_value, club) => {
        const applePayConfig = props.configsByClub[club.id]?.[PaymentMethod.ApplePay];
        const providerName = applePayConfig?.organizationPaymentProvider
          ? getFragmentData(
              OrganizationPaymentProviderFieldsFragmentDoc,
              applePayConfig.organizationPaymentProvider
            ).name
          : null;

        return applePayConfig ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-green-500" />
            <span className="text-sm text-muted-foreground">{providerName ?? '—'}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        );
      },
    },
    {
      key: 'cashbox',
      label: t('paymentsConfigs.table.columns.cashbox'),
      width: '200px',
      render: (_value, club) => {
        const cashboxConfig = props.cashboxConfigsByClub[club.id];

        return cashboxConfig ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-green-500" />
            <span className="text-sm text-muted-foreground">{cashboxConfig.name}</span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.clubs}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={(club) => props.onClubClick(club.id)}
      emptyTitle={t('paymentsConfigs.table.emptyTitle')}
      containerClassName="flex-1 min-h-0"
      pageSizeOptions={[20, 50, 100]}
    />
  );
}
