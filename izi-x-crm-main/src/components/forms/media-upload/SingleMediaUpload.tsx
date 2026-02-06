import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { useIntl } from 'react-intl';
import { cn, normalizeMediaUrl } from '@/src/components';
import { useMediaUpload } from './useMediaUpload';
import type { MediaUploadSingleProps } from './types';
import { getFormatsText, isFileAccepted } from './utils/fileAccept';

export function SingleMediaUpload(props: MediaUploadSingleProps): React.JSX.Element {
  const {
    value,
    onChange,
    onRemove,
    onPick,
    uploadMediaType,
    onUploaded,
    mediaValue,
    onMediaChange,
    className,
    placeholder,
    isLoading = false,
    isInvalid = false,
    error,
    disabled = false,
    accept = 'image/*',
    acceptedFormatsText,
    width,
    height,
    onUploadingChange,
    iconOnly = false,
    recommendedSize,
  } = props;

  const intl = useIntl();
  const { uploadMedia, loading: uploadLoading } = useMediaUpload();
  const [internalUploading, setInternalUploading] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastObjectUrlRef = useRef<string | null>(null);
  const isMediaMode = !!onMediaChange;
  const effectiveUrl = isMediaMode ? mediaValue?.url : value;

  const isUploading = isLoading || uploadLoading || internalUploading;

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  const cleanupObjectUrl = useCallback(() => {
    if (lastObjectUrlRef.current && lastObjectUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(lastObjectUrlRef.current);
    }

    lastObjectUrlRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupObjectUrl();
    };
  }, [cleanupObjectUrl]);

  const clearSelectedValue = useCallback(() => {
    cleanupObjectUrl();
    if (onMediaChange) {
      onMediaChange({});

      return;
    }

    if (onRemove) {
      onRemove();

      return;
    }

    onChange?.('');
  }, [cleanupObjectUrl, onChange, onMediaChange, onRemove]);

  const clearErrorAndValue = useCallback(() => {
    setInternalError(null);
    clearSelectedValue();
  }, [clearSelectedValue]);

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const previewSrc = useMemo(() => {
    if (!effectiveUrl) return undefined;

    return normalizeMediaUrl(effectiveUrl);
  }, [effectiveUrl]);

  const effectiveError = error || internalError;
  const effectiveInvalid = isInvalid || !!effectiveError;
  const shouldShowPreview = !!effectiveUrl && !effectiveInvalid;

  const formatsText = useMemo(
    () => getFormatsText({ intl, accept, acceptedFormatsText }),
    [accept, acceptedFormatsText, intl]
  );

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    setInternalError(null);

    // single file mode
    const file = files[0];

    if (!isFileAccepted(file, accept)) {
      setInternalError(intl.formatMessage({ id: 'photoUpload.errors.invalidType' }));
      clearSelectedValue();
      resetFileInput();

      return;
    }

    if (uploadMediaType) {
      cleanupObjectUrl();
      const previewUrl = URL.createObjectURL(file);

      lastObjectUrlRef.current = previewUrl;
      if (onMediaChange) {
        onMediaChange({ url: previewUrl, mediaId: undefined });
      } else {
        onChange?.(previewUrl);
      }

      setInternalUploading(true);

      try {
        const result = await uploadMedia(file, uploadMediaType);

        if (onMediaChange) {
          onMediaChange({ url: result.url, mediaId: result.mediaId });
        }

        onUploaded?.(result.mediaId);
      } catch {
        setInternalError(intl.formatMessage({ id: 'photoUpload.errors.uploadFailed' }));
        clearSelectedValue();
      } finally {
        setInternalUploading(false);
        resetFileInput();
      }

      return;
    }

    cleanupObjectUrl();
    const objectUrl = URL.createObjectURL(file);

    lastObjectUrlRef.current = objectUrl;

    if (onMediaChange) {
      onMediaChange({ url: objectUrl, mediaId: undefined });
    } else {
      onChange?.(objectUrl);
    }

    resetFileInput();
  };

  const triggerFilePicker = () => {
    if (disabled || isUploading) return;

    if (onPick) {
      onPick();

      return;
    }

    fileInputRef.current?.click();
  };

  const containerStyle = {
    width,
    height,
  } as React.CSSProperties;

  return (
    <div className={cn('space-y-2', className)}>
      <div
        className={cn(
          'relative rounded-lg border bg-card p-4 flex items-center justify-center text-center',
          effectiveInvalid ? 'border-destructive' : 'border-border',
          disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer hover:bg-muted/40'
        )}
        style={containerStyle}
        onClick={triggerFilePicker}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={handleFileChange}
        />

        {shouldShowPreview && previewSrc ? (
          <>
            <img
              src={previewSrc}
              alt="preview"
              className="w-full h-full object-cover rounded-md"
              style={{ maxHeight: height ?? undefined }}
            />
            {!disabled && !isUploading && (
              <button
                type="button"
                className="absolute top-2 right-2 rounded-full bg-background/80 p-1 shadow"
                onClick={(e) => {
                  e.stopPropagation();
                  clearErrorAndValue();
                }}
                aria-label="remove"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-5 w-5 text-muted-foreground" />
            )}

            {!iconOnly && (
              <div className="space-y-1">
                <div className="text-sm font-medium">
                  {placeholder ?? intl.formatMessage({ id: 'photoUpload.uploadPhoto' })}
                </div>
                <div className="text-xs text-muted-foreground">{formatsText}</div>
                {recommendedSize && (
                  <div className="text-xs text-muted-foreground">
                    {intl.formatMessage(
                      { id: 'photoUpload.recommendedSize' },
                      { size: recommendedSize }
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {isUploading && (
          <div className="absolute inset-0 rounded-lg bg-background/50 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
      </div>

      {effectiveError && <div className="text-xs text-destructive">{effectiveError}</div>}
    </div>
  );
}
