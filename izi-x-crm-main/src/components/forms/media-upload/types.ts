import type { MessageKey } from '@/src/generated/messages';
import type { MediaType } from '@graphql/generated/graphql';

export type MediaValue = {
  url?: string;
  mediaId?: string;
};

export interface MediaGalleryUploadSize {
  /** Size for existing thumbnails */
  thumb: { width: number; height: number };
  /** Size for the "add" button */
  add: { width: number; height: number };
  /** Container max height (scrolls when exceeded) */
  maxHeightPx: number;
}

type CommonSingleProps = {
  className?: string;
  placeholder?: string;
  isLoading?: boolean;
  isInvalid?: boolean;
  /** External error text: component will become invalid and hide preview when error is present */
  error?: string | null;
  disabled?: boolean;
  accept?: string;
  acceptedFormatsText?: string;
  width?: string | number;
  height?: string | number;
  /** Callback called when upload state changes (true when uploading, false when done) */
  onUploadingChange?: (isUploading: boolean) => void;
  /** If true, hides all text labels, showing only the upload icon */
  iconOnly?: boolean;
  /** Recommended image dimensions (e.g., "350x210 px") */
  recommendedSize?: string;
};

export type MediaUploadSingleProps = CommonSingleProps & {
  /**
   * Single mode: either URL string (legacy) or mediaValue (preferred)
   */
  value?: string;
  onChange?: (value: string) => void;
  onRemove?: () => void;
  onPick?: () => void;

  /** If set, component will upload selected file via backend and call onUploaded with mediaId */
  uploadMediaType?: MediaType;
  onUploaded?: (mediaId: string) => void;

  mediaValue?: MediaValue;
  onMediaChange?: (value: MediaValue) => void;

  /** Gallery-only props must not appear */
  mediaIds?: never;
};

export type MediaUploadGalleryProps = {
  /** Gallery mode: if present, component behaves like the old MediaGalleryUpload */
  mediaIds: string[];
  onChangeMediaIds: (ids: string[]) => void;
  /**
   * Optional URL resolver for existing media ids (e.g. from server data).
   * Newly uploaded media urls are tracked internally and will override this.
   */
  resolveUrl?: (mediaId: string) => string | null | undefined;
  maxMedia: number;
  uploadMediaType: MediaType;
  accept: string;
  recommendedSize?: string;
  /** If provided, we show snackbar.error when max is reached */
  maxReachedErrorKey?: MessageKey;
  /** If provided, we show snackbar.warning when user selected more than remaining */
  maxWarningKey?: MessageKey;
  size: MediaGalleryUploadSize;
  iconOnlyAdd?: boolean;
  className?: string;
  onUploadedMediaUrl?: (mediaId: string, url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;

  /** Single-only props must not appear */
  value?: never;
  onChange?: never;
  onRemove?: never;
  onPick?: never;
  mediaValue?: never;
  onMediaChange?: never;
  acceptedFormatsText?: never;
  error?: never;
  isInvalid?: never;
  isLoading?: never;
  disabled?: never;
  width?: never;
  height?: never;
  iconOnly?: never;
};

export type MediaUploadProps = MediaUploadSingleProps | MediaUploadGalleryProps;

export function isGalleryProps(props: MediaUploadProps): props is MediaUploadGalleryProps {
  return Array.isArray((props as MediaUploadGalleryProps).mediaIds);
}
