import React from 'react';
import { GalleryMediaUpload } from './GalleryMediaUpload';
import { SingleMediaUpload } from './SingleMediaUpload';
import { isGalleryProps, type MediaUploadProps } from './types';

export function MediaUpload(props: MediaUploadProps): React.JSX.Element {
  if (isGalleryProps(props)) {
    return <GalleryMediaUpload {...props} />;
  }

  return <SingleMediaUpload {...props} />;
}

export type { MediaGalleryUploadSize, MediaUploadProps, MediaValue } from './types';
