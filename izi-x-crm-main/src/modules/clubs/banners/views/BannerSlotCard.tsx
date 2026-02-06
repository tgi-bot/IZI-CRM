import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Tag } from 'antd';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components';
import { MediaUpload } from '@/src/components';
import { MediaType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

interface BannerSlotCardProps {
  title: string;
  mediaIds: string[];
  resolveUrl: (mediaId: string) => string | null | undefined;
  onChangeMediaIds: (ids: string[]) => void;
  onUploadedMediaUrl: (mediaId: string, url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
  badgeVariant?: 'default' | 'secondary' | 'outlined';
  size?: 'sm' | 'md';
  maxImages: number;
}

export const BannerSlotCard: FC<BannerSlotCardProps> = ({
  title,
  mediaIds,
  resolveUrl,
  onChangeMediaIds,
  onUploadedMediaUrl,
  onUploadingChange,
  badgeVariant = 'outlined',
  size = 'sm',
  maxImages,
}) => {
  const intl = useIntl();

  const gallerySize =
    size === 'md'
      ? { thumb: { width: 120, height: 80 }, add: { width: 180, height: 120 }, maxHeightPx: 150 }
      : { thumb: { width: 120, height: 80 }, add: { width: 180, height: 120 }, maxHeightPx: 150 };

  return (
    <Card>
      <CardHeader className="pb-2 pt-3 px-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-bold">{title}</CardTitle>
          <Tag variant={badgeVariant === 'outlined' ? 'outlined' : undefined} className="text-xs">
            {intl.formatMessage(
              { id: 'banners.form.fields.photosCount' },
              { count: mediaIds.length }
            )}
          </Tag>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 px-3 pb-3">
        <MediaUpload
          mediaIds={mediaIds}
          onChangeMediaIds={onChangeMediaIds}
          resolveUrl={resolveUrl}
          onUploadedMediaUrl={onUploadedMediaUrl}
          onUploadingChange={onUploadingChange}
          maxMedia={maxImages}
          uploadMediaType={MediaType.Image}
          accept="image/*"
          recommendedSize="430x220 px"
          maxReachedErrorKey={'banners.form.errors.maxMediaReached' as MessageKey}
          maxWarningKey={'banners.form.errors.maxMediaWarning' as MessageKey}
          size={gallerySize}
          iconOnlyAdd={true}
          className="max-h-[150px]"
        />
      </CardContent>
    </Card>
  );
};
