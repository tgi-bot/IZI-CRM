import { useEffect, useState } from 'react';
import type { FC, ReactNode } from 'react';
import * as React from 'react';
import { useIntl } from 'react-intl';
import { Trash2, Monitor, Clock } from 'lucide-react';
import { Button } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { DataTable, type DataTableColumn } from '@/src/components';
import type { WidgetRuleFieldsFragment } from '@graphql/generated/graphql';

interface RotatingWidgetImageProps {
  mediaUrls: string[];
  rotationSeconds: number;
  mediaCount: number;
}

const RotatingWidgetImage: FC<RotatingWidgetImageProps> = ({
  mediaUrls,
  rotationSeconds,
  mediaCount,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (mediaUrls.length === 0) return;

    const interval = setInterval(
      () => {
        setCurrentIndex((prev) => (prev + 1) % mediaUrls.length);
      },
      (rotationSeconds || 7) * 1000
    );

    return () => clearInterval(interval);
  }, [mediaUrls.length, rotationSeconds]);

  if (mediaUrls.length === 0) return null;

  const currentImage = mediaUrls[currentIndex];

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

export interface WidgetRuleListViewProps {
  rules: WidgetRuleFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (rule: WidgetRuleFieldsFragment) => void;
  onRowDelete: (rule: WidgetRuleFieldsFragment) => void;
}
export function WidgetRuleListView(props: WidgetRuleListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const formatTargets = (rule: WidgetRuleFieldsFragment): string => {
    const deviceCount = rule.targetDeviceIds.length;
    const zoneCount = rule.targetZoneIds.length;

    const parts: string[] = [];

    if (deviceCount > 0) {
      parts.push(
        intl.formatMessage({ id: 'banners.table.targets.devices' }, { count: deviceCount })
      );
    }

    if (zoneCount > 0) {
      parts.push(intl.formatMessage({ id: 'banners.table.targets.zones' }, { count: zoneCount }));
    }

    return parts.length > 0 ? parts.join(', ') : '-';
  };

  const getAllMediaUrls = (rule: WidgetRuleFieldsFragment): string[] => {
    const freeMediaUrls =
      rule.slots?.free?.flatMap((slot) => slot.media?.map((m) => m.url) ?? []) ?? [];
    const busyMediaUrls = rule.slots?.busy?.map((m) => m.url) ?? [];

    return [...freeMediaUrls, ...busyMediaUrls].filter(Boolean);
  };

  const getTotalMediaCount = (rule: WidgetRuleFieldsFragment): number => {
    const freeCount =
      rule.slots?.free?.reduce((sum, slot) => sum + (slot.mediaIds?.length ?? 0), 0) ?? 0;
    const busyCount = rule.slots?.busyMediaIds?.length ?? 0;

    return freeCount + busyCount;
  };

  const columns: DataTableColumn<WidgetRuleFieldsFragment>[] = [
    {
      key: 'name',
      label: t('banners.table.columns.name'),
      width: '240px',
      render: (_value, rule) => {
        const mediaUrls = getAllMediaUrls(rule);
        const mediaCount = getTotalMediaCount(rule);

        return (
          <div className="flex items-center gap-3">
            <RotatingWidgetImage
              mediaUrls={mediaUrls}
              rotationSeconds={rule.slots?.rotationSeconds ?? 7}
              mediaCount={mediaCount}
            />
            <span className="text-sm font-medium truncate">{rule.name}</span>
          </div>
        );
      },
    },
    {
      key: 'targets',
      label: t('banners.table.columns.targets'),
      width: '200px',
      render: (_value, rule) => (
        <span className="text-sm text-muted-foreground">{formatTargets(rule)}</span>
      ),
    },
    {
      key: 'schedule',
      label: t('banners.table.columns.schedule'),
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
      key: 'rotation',
      label: t('banners.table.columns.rotation'),
      width: '150px',
      render: (_value, rule) => (
        <div className="flex items-center gap-2">
          <Monitor size={14} className="text-muted-foreground flex-shrink-0" />
          <span className="text-sm text-muted-foreground">
            {intl.formatMessage(
              { id: 'banners.table.rotation.seconds' },
              { seconds: rule.slots?.rotationSeconds ?? 7 }
            )}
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
      emptyTitle={t('banners.table.emptyTitle')}
      emptyDescription={t('banners.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
