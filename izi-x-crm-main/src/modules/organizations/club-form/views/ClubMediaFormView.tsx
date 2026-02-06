import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { MediaType } from '@graphql/generated/graphql';
import { MediaUpload, Field, FieldLabel, FieldContent, FieldDescription } from '@/src/components';
import { useMediaFieldsForm } from '../hooks/useMediaFieldsForm';

/**
 * ClubMediaFormView
 *
 * Pure UI:
 * - No hooks
 * - No local state
 */
export function ClubMediaFormView(props: ReturnType<typeof useMediaFieldsForm>): ReactNode {
  const intl = useIntl();
  const lastIndex = props.values.interior.length - 1;

  return (
    <div className="space-y-6">
      <Field>
        <FieldLabel>{intl.formatMessage({ id: 'clubs.form.cover' })}</FieldLabel>
        <FieldDescription>
          {intl.formatMessage({ id: 'clubs.form.coverDescription' })}
        </FieldDescription>
        <FieldContent>
          <MediaUpload
            mediaValue={props.values.cover}
            onMediaChange={props.setCover}
            uploadMediaType={MediaType.Image}
            accept=".jpg, .jpeg, .png, .webp*"
            acceptedFormatsText={intl.formatMessage({ id: 'clubs.form.coverHintText' })}
            height={150}
            recommendedSize="350x290 px"
          />
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel>{intl.formatMessage({ id: 'clubs.form.interior' })}</FieldLabel>
        <FieldDescription>
          {intl.formatMessage({ id: 'clubs.form.interiorDescription' })}
        </FieldDescription>
        <FieldContent>
          <div className="grid grid-cols-2 gap-4">
            {props.values.interior.map((media, index) => {
              const node = (
                <MediaUpload
                  mediaValue={media}
                  onMediaChange={(next) => props.setInteriorAt(index, next)}
                  uploadMediaType={MediaType.Image}
                  accept=".jpg, .jpeg, .png, .webp"
                  placeholder={intl.formatMessage({ id: 'clubs.form.interiorUploadText' })}
                  height={150}
                  recommendedSize="350x290 px"
                />
              );

              const centered = props.values.interior.length % 2 === 1 && index === lastIndex;

              if (centered) {
                return (
                  <div key={`interior:${index}`} className="col-span-2 flex justify-center">
                    <div className="w-1/2">{node}</div>
                  </div>
                );
              }

              return (
                <div key={`interior:${index}`} className="w-full">
                  {node}
                </div>
              );
            })}
          </div>
        </FieldContent>
      </Field>
    </div>
  );
}
