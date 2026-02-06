import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { cn, useSnackbar } from '@/src/components';
import { useMediaUpload } from './useMediaUpload';
import type { MediaUploadGalleryProps } from './types';
import { SingleMediaUpload } from './SingleMediaUpload';

export function GalleryMediaUpload(props: MediaUploadGalleryProps): React.JSX.Element {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const { uploadMedia } = useMediaUpload();

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [uploadingTempIds, setUploadingTempIds] = useState<Set<string>>(new Set());
  const [replacingTempIds, setReplacingTempIds] = useState<Set<string>>(new Set());
  const [uploadedUrls, setUploadedUrls] = useState<Map<string, string>>(new Map());

  const uploadingMediaIds = useMemo(() => Array.from(uploadingTempIds), [uploadingTempIds]);
  const isUploading = uploadingTempIds.size > 0 || replacingTempIds.size > 0;

  useEffect(() => {
    props.onUploadingChange?.(isUploading);
  }, [isUploading, props]);

  const getUrl = useCallback(
    (mediaId: string) => {
      return uploadedUrls.get(mediaId) ?? props.resolveUrl?.(mediaId) ?? null;
    },
    [uploadedUrls, props.resolveUrl]
  );

  const remaining = props.maxMedia - props.mediaIds.length - uploadingMediaIds.length;

  const addFiles = useCallback(
    async (files: File[]) => {
      if (remaining <= 0) {
        if (props.maxReachedErrorKey) {
          snackbar.error(
            intl.formatMessage({ id: props.maxReachedErrorKey }, { max: props.maxMedia })
          );
        }

        return;
      }

      const filesToUpload = files.slice(0, remaining);

      if (filesToUpload.length < files.length && props.maxWarningKey) {
        snackbar.warning(
          intl.formatMessage(
            { id: props.maxWarningKey },
            {
              max: props.maxMedia,
              uploaded: filesToUpload.length,
              skipped: files.length - filesToUpload.length,
            }
          )
        );
      }

      const newIds: string[] = [];

      for (const file of filesToUpload) {
        const tempId = `temp-${Date.now()}-${Math.random()}`;

        setUploadingTempIds((prev) => new Set([...prev, tempId]));

        try {
          const result = await uploadMedia(file, props.uploadMediaType);

          newIds.push(result.mediaId);
          props.onUploadedMediaUrl?.(result.mediaId, result.url);
          setUploadedUrls((prev) => {
            const next = new Map(prev);

            next.set(result.mediaId, result.url);

            return next;
          });
        } catch {
          snackbar.error(intl.formatMessage({ id: 'photoUpload.errors.uploadFailed' }));
        } finally {
          setUploadingTempIds((prev) => {
            const next = new Set(prev);

            next.delete(tempId);

            return next;
          });
        }
      }

      if (newIds.length > 0) {
        props.onChangeMediaIds([...props.mediaIds, ...newIds]);
      }
    },
    [remaining, props, uploadMedia, intl, snackbar]
  );

  const replaceAt = useCallback(
    async (index: number, file: File) => {
      const tempId = `replace-${index}-${Date.now()}-${Math.random()}`;

      setReplacingTempIds((prev) => new Set([...prev, tempId]));

      try {
        const result = await uploadMedia(file, props.uploadMediaType);

        props.onUploadedMediaUrl?.(result.mediaId, result.url);
        setUploadedUrls((prev) => {
          const next = new Map(prev);

          next.set(result.mediaId, result.url);

          return next;
        });

        const next = [...props.mediaIds];

        next[index] = result.mediaId;
        props.onChangeMediaIds(next);
      } catch {
        snackbar.error(intl.formatMessage({ id: 'photoUpload.errors.uploadFailed' }));
      } finally {
        setReplacingTempIds((prev) => {
          const next = new Set(prev);

          next.delete(tempId);

          return next;
        });
      }
    },
    [props, uploadMedia, intl, snackbar]
  );

  const removeAt = useCallback(
    (index: number) => {
      const next = props.mediaIds.filter((_, i) => i !== index);

      props.onChangeMediaIds(next);
    },
    [props]
  );

  const reorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const next = [...props.mediaIds];
      const [moved] = next.splice(fromIndex, 1);

      if (!moved) return;
      next.splice(toIndex, 0, moved);
      props.onChangeMediaIds(next);
    },
    [props]
  );

  const isReplacingIndex = useCallback(
    (index: number) =>
      Array.from(replacingTempIds).some((id) => id.startsWith(`replace-${index}-`)),
    [replacingTempIds]
  );

  return (
    <div
      className={cn(
        'flex flex-wrap gap-1.5 min-h-[80px] p-1.5 border border-dashed border-border rounded-lg overflow-y-auto',
        props.className
      )}
      style={{ maxHeight: props.size.maxHeightPx }}
    >
      {props.mediaIds.map((mediaId, index) => {
        const url = getUrl(mediaId);
        const isReplacing = isReplacingIndex(index);

        return (
          <div
            key={mediaId}
            draggable
            onDragStart={(e) => {
              setDraggedIndex(index);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/html', String(index));
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(e) => {
              e.preventDefault();
              const draggedIdx = Number(e.dataTransfer.getData('text/html'));

              if (draggedIdx !== index && draggedIdx !== null) {
                reorder(draggedIdx, index);
              }

              setDraggedIndex(null);
            }}
            onDragEnd={() => {
              setDraggedIndex(null);
            }}
            className={cn('cursor-move transition-opacity', draggedIndex === index && 'opacity-50')}
          >
            <SingleMediaUpload
              value={url ?? undefined}
              isLoading={isReplacing}
              onRemove={() => removeAt(index)}
              onPick={() => {
                const input = document.createElement('input');

                input.type = 'file';
                input.accept = props.accept;
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];

                  if (file) void replaceAt(index, file);
                };

                input.click();
              }}
              width={props.size.thumb.width}
              height={props.size.thumb.height}
              className={cn('m-0 [&>div]:p-0 [&>div]:rounded')}
              iconOnly={true}
            />
          </div>
        );
      })}

      {uploadingMediaIds.map((tempId) => (
        <SingleMediaUpload
          key={tempId}
          isLoading={true}
          width={props.size.thumb.width}
          height={props.size.thumb.height}
          className={cn('m-0 [&>div]:p-0 [&>div]:rounded')}
          iconOnly={true}
        />
      ))}

      {props.mediaIds.length + uploadingMediaIds.length < props.maxMedia && (
        <div
          style={{ width: props.size.add.width, height: props.size.add.height }}
          className={cn('m-0')}
        >
          {/* use native input to support multiple selection */}
          <SingleMediaUpload
            onPick={() => {
              const input = document.createElement('input');

              input.type = 'file';
              input.accept = props.accept;
              input.multiple = true;
              input.onchange = (e) => {
                const files = Array.from((e.target as HTMLInputElement).files || []);

                if (files.length > 0) void addFiles(files);
              };

              input.click();
            }}
            accept={props.accept}
            width={props.size.add.width}
            height={props.size.add.height}
            iconOnly={props.iconOnlyAdd ?? false}
            className={cn('m-0 [&>div]:p-0 [&>div]:border-dashed')}
            recommendedSize={props.recommendedSize}
          />
        </div>
      )}
    </div>
  );
}
