import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Clock, Trash2 } from 'lucide-react';
import { Input } from 'antd';
import { EntityField, EntityMetadata, EntitySection, Button, DialogFooter } from '@/src/components';

const { TextArea } = Input;

import { DeviceListItem } from '@/src/entities/device/views/DeviceListItem';
import type { DeviceHoldFieldsFragment, DeviceListItemFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

interface HoldViewProps {
  hold: DeviceHoldFieldsFragment;
  onUpdate: () => void;
  onDelete: () => void;
}

export const HoldView: FC<HoldViewProps> = ({ hold, onDelete }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const toDateTimeLocalValue = (date: string) => {
    const d = new Date(date);
    const pad = (n: number) => String(n).padStart(2, '0');

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const fromValue = toDateTimeLocalValue(hold.startAt);
  const toValue = toDateTimeLocalValue(hold.endAt);
  const commentValue = hold.reason ?? '';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4">
        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('common.hold.view.start')}
            icon={Clock}
            value={<Input type="datetime-local" value={fromValue} disabled readOnly />}
          />
          <EntityField
            label={t('common.hold.view.end')}
            icon={Clock}
            value={<Input type="datetime-local" value={toValue} disabled readOnly />}
          />
        </div>

        <div className="grid grid-cols-1 gap-4">
          <EntityField
            label={t('common.hold.view.reason')}
            value={
              <TextArea
                value={commentValue}
                placeholder={t('common.hold.view.reason')}
                disabled
                readOnly
              />
            }
          />
        </div>
      </div>

      <EntitySection title={t('common.hold.view.device')}>
        {hold.device ? (
          <DeviceListItem device={hold.device as DeviceListItemFragment} />
        ) : (
          <div className="text-sm text-muted-foreground">{hold.deviceId}</div>
        )}
      </EntitySection>

      <EntityMetadata items={[{ label: `${t('common.hold.view.id')}:`, value: hold.id }]} />

      <DialogFooter className="pt-4 border-t mt-6">
        <div className="flex items-center justify-end gap-3 w-full">
          <Button
            type="button"
            variant="destructive"
            onClick={onDelete}
            className="flex items-center gap-2"
          >
            <Trash2 size={16} />
            {t('dataTable.actions.delete')}
          </Button>
        </div>
      </DialogFooter>
    </div>
  );
};
