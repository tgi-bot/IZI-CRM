import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { FieldSet, FieldDescription, FieldGroup, FieldError } from '@/src/components';
import { Tag } from 'antd';
import { cn } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { MediaUpload } from '@/src/components';
import { MediaType } from '@graphql/generated/graphql';

interface ScreensaverMediaSectionProps {
  mediaIds: string[];
  resolveUrl: (mediaId: string) => string | null | undefined;
  onChangeMediaIds: (ids: string[]) => void;
  onUploadedMediaUrl: (mediaId: string, url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
  totalMedia: number;
  error?: string;
}

export const ScreensaverMediaSection: FC<ScreensaverMediaSectionProps> = ({
  mediaIds,
  resolveUrl,
  onChangeMediaIds,
  onUploadedMediaUrl,
  onUploadingChange,
  totalMedia,
  error,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const MAX_MEDIA = 10;

  return (
    <FieldSet>
      <FieldDescription>{t('screensavers.form.fields.mediaDescription')}</FieldDescription>
      <FieldGroup>
        <p className="text-xs text-muted-foreground">
          {intl.formatMessage(
            { id: 'screensavers.form.fields.mediaLimitHint' },
            { max: MAX_MEDIA }
          )}
        </p>

        <div className="space-y-2">
          <MediaUpload
            mediaIds={mediaIds}
            onChangeMediaIds={onChangeMediaIds}
            resolveUrl={resolveUrl}
            onUploadedMediaUrl={onUploadedMediaUrl}
            onUploadingChange={onUploadingChange}
            maxMedia={MAX_MEDIA}
            uploadMediaType={MediaType.Image}
            accept="image/*"
            recommendedSize="1920x1080 px"
            maxReachedErrorKey={'screensavers.form.errors.maxMediaReached' as MessageKey}
            maxWarningKey={'screensavers.form.errors.maxMediaWarning' as MessageKey}
            size={{
              thumb: { width: 280, height: 200 },
              add: { width: 280, height: 200 },
              maxHeightPx: 300,
            }}
            className={cn('max-h-[300px]')}
          />
        </div>

        {error && <FieldError>{error}</FieldError>}

        {totalMedia > 0 && (
          <div className="pt-2">
            <Tag className="text-xs">
              {intl.formatMessage(
                { id: 'screensavers.form.fields.totalMediaUploaded' },
                { count: totalMedia }
              )}
            </Tag>
          </div>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
