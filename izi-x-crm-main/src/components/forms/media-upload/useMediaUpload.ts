import { useMutation } from '@apollo/client/react';
import {
  CreateImageUploadDocument,
  ConfirmUploadDocument,
  MediaType,
} from '@graphql/generated/graphql';
import { logger } from '@/src/core';
import { useSnackbar } from '@/src/components';
import { useIntl } from 'react-intl';

/**
 * Media upload result
 */
export interface MediaUploadResult {
  uploadId: string;
  mediaId: string;
  url: string;
}
/**
 * Hook to upload media
 * Validates file format, creates upload, uploads to S3, confirms upload
 * @returns Upload function and loading state
 */
export function useMediaUpload(): {
  uploadMedia: (file: File, mediaType: MediaType) => Promise<MediaUploadResult>;
  loading: boolean;
  error: unknown;
} {
  const [createImageUploadMutation, { loading: createLoading, error: createError }] =
    useMutation(CreateImageUploadDocument);

  const [confirmUploadMutation, { loading: confirmLoading, error: confirmError }] =
    useMutation(ConfirmUploadDocument);

  const intl = useIntl();
  const snackbar = useSnackbar();

  const loading = createLoading || confirmLoading;
  const error = createError || confirmError;

  /**
   * Validate file format
   * @param file - File to validate
   * @param mediaType - Expected media type
   * @throws Error if file format is invalid
   */
  const validateFileFormat = (file: File, mediaType: MediaType): void => {
    if (mediaType === MediaType.Svg) {
      // Logo: only SVG
      if (file.type !== 'image/svg+xml') {
        throw new Error(intl.formatMessage({ id: 'mediaUpload.errors.logoFormat' }));
      }
    } else if (mediaType === MediaType.Image) {
      // Cover and interior photos: only images (not SVG)
      if (file.type === 'image/svg+xml') {
        throw new Error(intl.formatMessage({ id: 'mediaUpload.errors.imageFormat' }));
      }

      if (!file.type.startsWith('image/')) {
        throw new Error(intl.formatMessage({ id: 'mediaUpload.errors.notImage' }));
      }
    }
  };

  /**
   * Upload file to S3
   * @param file - File to upload
   * @param uploadUrl - Presigned URL from createImageUpload
   * @param method - HTTP method (usually PUT)
   */
  const uploadFileToS3 = async (file: File, uploadUrl: string, method: string): Promise<void> => {
    try {
      const response = await fetch(uploadUrl, {
        method,
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!response.ok) {
        const errorMessage = intl.formatMessage(
          { id: 'mediaUpload.errors.s3UploadFailed' },
          { statusText: response.statusText }
        );
        const error = new Error(errorMessage);

        logger.error('Failed to upload file to S3', 'MediaUploadService', error);
        snackbar.error(errorMessage);
        throw error;
      }
    } catch (error) {
      logger.error(
        'Failed to upload file to S3',
        'MediaUploadService',
        error instanceof Error ? error : new Error(String(error))
      );
      // If error is already localized (from our code), use it; otherwise use generic message
      const errorMessage =
        error instanceof Error && error.message.includes('Failed to upload file to S3')
          ? error.message
          : intl.formatMessage({ id: 'mediaUpload.errors.uploadFailed' });

      snackbar.error(errorMessage);
      throw error;
    }
  };

  /**
   * Upload media
   * @param file - File to upload
   * @param mediaType - Media type (SVG for logo, IMAGE for cover/interior)
   * @returns Upload result with uploadId and mediaId
   */
  const uploadMedia = async (file: File, mediaType: MediaType): Promise<MediaUploadResult> => {
    // 1. Validate file format
    validateFileFormat(file, mediaType);

    // 2. Create image upload
    const createResult = await createImageUploadMutation({ variables: { type: mediaType } });

    if (!createResult.data?.createImageUpload) {
      const errorMessage = intl.formatMessage({ id: 'mediaUpload.errors.createUploadFailed' });

      throw new Error(errorMessage);
    }

    const { uploadId, uploadUrl, method } = createResult.data.createImageUpload;

    // 3. Upload file to S3
    await uploadFileToS3(file, uploadUrl, method);

    // 4. Confirm upload
    const confirmResult = await confirmUploadMutation({ variables: { uploadId } });

    if (!confirmResult.data?.confirmUpload?.id) {
      const errorMessage = intl.formatMessage({ id: 'mediaUpload.errors.confirmUploadFailed' });

      throw new Error(errorMessage);
    }

    return {
      uploadId,
      mediaId: confirmResult.data.confirmUpload.id,
      url: confirmResult.data.confirmUpload.url,
    };
  };

  return {
    uploadMedia,
    loading,
    error,
  };
}
