import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { FieldSet, FieldDescription, FieldGroup, FieldError } from '@/src/components';
import { Tag } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
import { BannerSlotCard } from './BannerSlotCard';

interface WidgetSlotsSectionProps {
  freeSlots: Array<{
    index: number;
    mediaIds: string[];
    resolveUrl: (mediaId: string) => string | null | undefined;
  }>;
  busy: {
    mediaIds: string[];
    resolveUrl: (mediaId: string) => string | null | undefined;
  };
  onFreeSlotChangeMediaIds: (slotIndex: number, mediaIds: string[]) => void;
  onBusySlotChangeMediaIds: (mediaIds: string[]) => void;
  onUploadedMediaUrl: (mediaId: string, url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
  error?: string;
}

export const WidgetSlotsSection: FC<WidgetSlotsSectionProps> = ({
  freeSlots,
  busy,
  onFreeSlotChangeMediaIds,
  onBusySlotChangeMediaIds,
  onUploadedMediaUrl,
  onUploadingChange,
  error,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const MAX_MEDIA_PER_SLOT = 5;

  const totalMedia =
    freeSlots.reduce((sum, slot) => sum + slot.mediaIds.length, 0) + busy.mediaIds.length;

  return (
    <FieldSet>
      <FieldDescription>{t('banners.form.fields.mediaDescription')}</FieldDescription>
      <FieldGroup>
        <p className="text-xs text-muted-foreground">
          {t('banners.form.fields.mediaRotationHint')}
        </p>
        <p className="text-xs text-muted-foreground">
          {intl.formatMessage(
            { id: 'banners.form.fields.mediaLimitHint' },
            { max: MAX_MEDIA_PER_SLOT }
          )}
        </p>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              {t('banners.form.slots.freeMode')}
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {freeSlots.map((slot) => {
              return (
                <BannerSlotCard
                  key={slot.index}
                  title={intl.formatMessage(
                    { id: 'banners.form.slots.freeSlotTitle' },
                    { index: slot.index + 1 }
                  )}
                  mediaIds={slot.mediaIds}
                  resolveUrl={slot.resolveUrl}
                  onChangeMediaIds={(mediaIds) => onFreeSlotChangeMediaIds(slot.index, mediaIds)}
                  onUploadedMediaUrl={onUploadedMediaUrl}
                  onUploadingChange={onUploadingChange}
                  badgeVariant="outlined"
                  size="sm"
                  maxImages={MAX_MEDIA_PER_SLOT}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-2 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              {t('banners.form.slots.busyMode')}
            </span>
          </div>
          <BannerSlotCard
            title={t('banners.form.slots.busySlotTitle')}
            mediaIds={busy.mediaIds}
            resolveUrl={busy.resolveUrl}
            onChangeMediaIds={onBusySlotChangeMediaIds}
            onUploadedMediaUrl={onUploadedMediaUrl}
            onUploadingChange={onUploadingChange}
            badgeVariant="secondary"
            size="md"
            maxImages={MAX_MEDIA_PER_SLOT}
          />
        </div>

        {error && <FieldError>{error}</FieldError>}

        {totalMedia > 0 && (
          <div className="pt-2">
            <Tag className="text-xs">
              {intl.formatMessage(
                { id: 'banners.form.fields.totalMediaUploaded' },
                { count: totalMedia }
              )}
            </Tag>
          </div>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
