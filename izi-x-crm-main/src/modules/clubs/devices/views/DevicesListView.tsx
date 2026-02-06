import React, { useMemo } from 'react';
import type { FC, MouseEvent } from 'react';
import { useIntl } from 'react-intl';
import type { DeviceWithAvailability } from '../hooks/useDeviceList';
import {
  DataTable,
  type DataTableColumn,
  Button,
  FormattedDate,
  getDeviceTypeIconElement,
} from '@/src/components';
import { Tag } from 'antd';
import { AlertCircle, Archive, Edit2, Eye, Loader2, MapPin, RotateCcw } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { groupDevicesByZone, type TableRowItem } from '../utils/groupDevicesByZone';

type ZoneItem = { id: string; name: string };
export interface DevicesListViewProps {
  devices: DeviceWithAvailability[];
  zones: ZoneItem[];
  inventoryView: 'active' | 'archive';
  loading?: boolean;
  onView: (device: DeviceWithAvailability) => void;
  onEdit: (device: DeviceWithAvailability) => void;
  onToggleArchive: (device: DeviceWithAvailability) => void;
  archivingDeviceId: string | null;
  hasActiveFilters?: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DevicesListView: FC<DevicesListViewProps> = ({
  devices,
  zones,
  inventoryView,
  loading = false,
  onView,
  onEdit,
  onToggleArchive,
  archivingDeviceId,
  hasActiveFilters = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const groupedRows = useMemo(
    () => groupDevicesByZone(devices, zones, () => t('devices.list.zone.noZone')),
    [devices, zones, t]
  );
  const columns: DataTableColumn<TableRowItem>[] = [
    {
      key: 'device',
      label: t('devices.list.columns.device'),
      width: '300px',
      render: (_value, row) => {
        if (row.kind === 'zone') {
          return (
            <div className="flex items-center rounded-lg gap-2.5 py-2 bg-muted/50 -mx-4 px-4 w-fit">
              <MapPin size={14} className="text-blue-500" />
              <span className="text-xs font-bold uppercase tracking-wider">{row.zone.name}</span>
              <span className="text-xs font-bold">|</span>
              <span className="text-xs font-bold">{row.devicesCount}</span>
            </div>
          );
        }

        const device = row.device;
        const isUuidName = UUID_RE.test(device.name);

        return (
          <div className="flex items-center gap-2 min-w-0">
            {getDeviceTypeIconElement(device.type, 16, 'flex-shrink-0')}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium truncate">
                  {isUuidName ? `${device.name.slice(0, 8)}…` : device.name}
                </span>
                {isUuidName && <AlertCircle size={14} className="text-amber-500" />}
              </div>
              {device.createdAt && (
                <div className="text-xs text-muted-foreground mt-0.5">
                  {t('devices.view.created')}:{' '}
                  <FormattedDate value={device.createdAt} format="short" />
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'type',
      label: t('devices.list.columns.type'),
      width: '120px',
      render: (_value, row) => {
        if (row.kind === 'zone') {
          return null;
        }

        return <Tag className="text-xs">{row.device.type}</Tag>;
      },
    },
    {
      key: 'zone',
      label: t('devices.list.columns.zone'),
      width: '150px',
      render: (_value, row) => {
        if (row.kind === 'zone') {
          return null;
        }

        return <span className="text-sm">{row.zone.name}</span>;
      },
    },
    {
      key: 'uuid',
      label: t('devices.list.columns.uuid'),
      width: '250px',
      render: (_value, row) => {
        if (row.kind === 'zone') {
          return null;
        }

        return <span className="text-sm font-mono">{row.device.uuid}</span>;
      },
    },
    {
      key: 'actions',
      label: '',
      width: '120px',
      align: 'right',
      render: (_value, row) => {
        if (row.kind === 'zone') {
          return null;
        }

        const isArchiving = archivingDeviceId === row.device.id;
        const handleAction = (e: MouseEvent, action: () => void) => {
          e.stopPropagation();
          action();
        };

        return (
          <div className="flex items-center gap-2 justify-end">
            {inventoryView === 'archive' ? (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={(e) => handleAction(e, () => onEdit(row.device))}
                >
                  <Eye size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={(e) => handleAction(e, () => onToggleArchive(row.device))}
                  disabled={isArchiving}
                >
                  {isArchiving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <RotateCcw size={16} />
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={(e) => handleAction(e, () => onEdit(row.device))}
                >
                  <Edit2 size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-amber-500 hover:text-amber-600"
                  onClick={(e) => handleAction(e, () => onToggleArchive(row.device))}
                  disabled={isArchiving}
                >
                  {isArchiving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Archive size={16} />
                  )}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={groupedRows}
      loading={loading}
      totalCount={devices.length}
      page={1}
      pageSize={devices.length || 1}
      onPageChange={() => {}}
      onPageSizeChange={() => {}}
      hidePagination={true}
      onRowClick={(row) => {
        if (row.kind === 'device') {
          onView(row.device);
        }
      }}
      emptyTitle={
        inventoryView === 'archive' ? t('devices.list.emptyArchive') : t('devices.list.emptyTitle')
      }
      emptyDescription={
        hasActiveFilters
          ? t('devices.list.emptyDescriptionWithFilters')
          : inventoryView === 'archive'
            ? undefined
            : t('devices.list.emptyDescription')
      }
      containerClassName="flex-1 min-h-0"
    />
  );
};
