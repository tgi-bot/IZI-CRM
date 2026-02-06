import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Trash2 } from 'lucide-react';
import {
  ClubFeature,
  type ClubBasicFieldsFragment,
  type ClubFeature as ClubFeatureType,
} from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { DataTable, type DataTableColumn, Button, formatEnumLabel } from '@/src/components';
import { FeaturesCellView } from './FeaturesCellView';

export interface ClubsListViewProps {
  clubs: ClubBasicFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (club: ClubBasicFieldsFragment) => void;
  onRowDelete: (club: ClubBasicFieldsFragment) => void;
}
export function ClubsListView(props: ClubsListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const getFeatureLabel = (feature: ClubFeatureType): string =>
    formatEnumLabel(intl, ClubFeature, feature);

  const columns: DataTableColumn<ClubBasicFieldsFragment>[] = [
    {
      key: 'name',
      label: t('clubs.form.name'),
      width: '200px',
    },
    {
      key: 'city',
      label: t('clubs.form.city'),
      width: '120px',
    },
    {
      key: 'address',
      label: t('clubs.form.address'),
      width: '200px',
    },
    {
      key: 'contactPhone',
      label: t('clubs.form.phone'),
      type: 'phone',
      width: '180px',
    },
    {
      key: 'currency',
      label: t('clubs.form.currency'),
      width: '100px',
    },
    {
      key: 'features',
      label: t('clubs.form.features'),
      width: '220px',
      render: (_value, row) => {
        return (
          <FeaturesCellView
            features={row.features || []}
            getFeatureLabel={getFeatureLabel}
            noLabel={t('common.no')}
          />
        );
      },
    },
    {
      key: 'actions',
      label: '',
      width: '60px',
      align: 'right',
      render: (_value, row) => {
        if (!row.canDelete) {
          return null;
        }

        return (
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              props.onRowDelete(row);
            }}
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={props.clubs}
        loading={props.loading}
        totalCount={props.totalCount}
        page={props.page}
        pageSize={props.pageSize}
        onPageChange={props.onPageChange}
        onPageSizeChange={props.onPageSizeChange}
        onRowClick={props.onRowClick}
        emptyTitle={t('clubs.list.noClubs')}
        emptyDescription={t('clubs.list.noClubsDescription')}
        pageSizeOptions={[20, 50, 100]}
        containerClassName="flex-1 min-h-0"
      />
    </>
  );
}
