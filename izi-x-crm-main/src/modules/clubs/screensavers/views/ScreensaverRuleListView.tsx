import * as React from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Trash2, Clock } from 'lucide-react';
import { Button } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { DataTable, type DataTableColumn } from '@/src/components';
import type { ScreensaverRuleFieldsFragment } from '@graphql/generated/graphql';

interface ScreensaverImageProps {
  mediaUrls: string[];
  mediaCount: number;
}

const ScreensaverImage: FC<ScreensaverImageProps> = ({ mediaUrls, mediaCount }) => {
  if (mediaUrls.length === 0) return null;

  const currentImage = mediaUrls[0];

  return (
    <div className="w-12 h-8 rounded-lg border overflow-hidden relative flex-shrink-0 bg-muted border-border">
      <img
        key={currentImage}
        src={currentImage}
        alt=""
        className="w-full h-full object-cover transition-opacity duration-500"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      {mediaCount > 1 && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <span className="text-sm text-white font-black">+{mediaCount - 1}</span>
        </div>
      )}
    </div>
  );
};

export interface ScreensaverRuleListViewProps {
  rules: ScreensaverRuleFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (rule: ScreensaverRuleFieldsFragment) => void;
  onRowDelete: (rule: ScreensaverRuleFieldsFragment) => void;
}
export function ScreensaverRuleListView(props: ScreensaverRuleListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const formatTargets = (rule: ScreensaverRuleFieldsFragment): string => {
    const deviceCount = rule.targetDeviceIds.length;
    const zoneCount = rule.targetZoneIds.length;

    const parts: string[] = [];

    if (deviceCount > 0) {
      parts.push(
        intl.formatMessage({ id: 'screensavers.table.targets.devices' }, { count: deviceCount })
      );
    }

    if (zoneCount > 0) {
      parts.push(
        intl.formatMessage({ id: 'screensavers.table.targets.zones' }, { count: zoneCount })
      );
    }

    return parts.length > 0 ? parts.join(', ') : '-';
  };

  const columns: DataTableColumn<ScreensaverRuleFieldsFragment>[] = [
    {
      key: 'name',
      label: t('screensavers.table.columns.name'),
      width: '240px',
      render: (_value, rule) => {
        const mediaUrls = rule.media?.map((m) => m.url) ?? [];

        return (
          <div className="flex items-center gap-3">
            <ScreensaverImage mediaUrls={mediaUrls} mediaCount={rule.mediaIds.length} />
            <span className="text-sm font-medium truncate">{rule.name}</span>
          </div>
        );
      },
    },
    {
      key: 'targets',
      label: t('screensavers.table.columns.targets'),
      width: '200px',
      render: (_value, rule) => (
        <span className="text-sm text-muted-foreground">{formatTargets(rule)}</span>
      ),
    },
    {
      key: 'schedule',
      label: t('screensavers.table.columns.schedule'),
      width: '200px',
      render: (_value, rule) => (
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-muted-foreground flex-shrink-0" />
          <span className="text-sm text-muted-foreground truncate">
            {rule.schedule?.name ?? '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      label: '',
      width: '60px',
      align: 'right',
      render: (_value, rule) => {
        return (
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              props.onRowDelete(rule);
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
    <DataTable
      columns={columns}
      data={props.rules}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('screensavers.table.emptyTitle')}
      emptyDescription={t('screensavers.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
