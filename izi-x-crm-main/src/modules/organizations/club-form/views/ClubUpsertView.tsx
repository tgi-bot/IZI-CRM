import React from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Building2, Save } from 'lucide-react';
import { Button, Card, CardContent } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useIntl } from 'react-intl';
import { useLocale } from '@/src/core';
import { ClubUpsertStep } from '../types';
import type { useClubForm } from '../hooks/useClubForm';
import { ClubDataFormView } from './ClubDataFormView';
import { ClubMediaFormView } from './ClubMediaFormView';

/**
 * ClubUpsertView
 *
 * UI:
 * - Uses locale (direction) for correct arrow direction in buttons
 */
export function ClubUpsertView(props: ReturnType<typeof useClubForm>): ReactNode {
  const intl = useIntl();
  const { direction } = useLocale();
  const isDataStep = props.currentStep === ClubUpsertStep.DATA;
  const isMediaStep = props.currentStep === ClubUpsertStep.MEDIA;
  const isSaveDisabled = props.loading || props.readOnly;

  const title =
    props.mode === 'edit'
      ? intl.formatMessage({ id: 'clubs.modal.editTitle' })
      : intl.formatMessage({ id: 'clubs.modal.createTitle' });
  const subtitle =
    props.mode === 'edit'
      ? intl.formatMessage({ id: 'clubs.modal.editDescription' })
      : intl.formatMessage({ id: 'clubs.modal.createDescription' });

  const cancelLabel = intl.formatMessage({ id: 'clubs.form.cancel' });
  const backLabel = intl.formatMessage({ id: 'clubs.form.back' });
  const nextLabel = intl.formatMessage({ id: 'clubs.form.next' });
  const saveLabel = intl.formatMessage({ id: 'clubs.form.save' });

  return (
    <PageContent>
      <form onSubmit={props.onSubmit} className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
                <Building2 size={24} />
              </div>
              <div className="flex-1">
                <div className="text-lg font-semibold">{title}</div>
                <div className="text-sm text-muted-foreground">{subtitle}</div>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  type="button"
                  onClick={props.onCancel}
                  disabled={props.loading}
                >
                  {cancelLabel}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            {props.currentStep === ClubUpsertStep.DATA ? (
              <ClubDataFormView {...props.dataForm} />
            ) : (
              <ClubMediaFormView {...props.mediaForm} />
            )}
          </CardContent>
        </Card>

        <div className="flex justify-between items-center">
          <div>
            {isMediaStep && (
              <Button
                variant="outline"
                type="button"
                onClick={props.onBack}
                disabled={props.loading}
              >
                {backLabel}
              </Button>
            )}
          </div>

          <div className="flex gap-3">
            {isDataStep ? (
              <Button variant="brand" type="button" onClick={props.onNext} disabled={props.loading}>
                {nextLabel}
                {direction === 'rtl' ? <ArrowLeft size={20} /> : <ArrowRight size={20} />}
              </Button>
            ) : (
              <Button
                variant="brand"
                type="button"
                onClick={props.onSaveClick}
                disabled={isSaveDisabled}
                loading={props.loading}
              >
                <Save size={20} />
                {saveLabel}
              </Button>
            )}
          </div>
        </div>
      </form>
    </PageContent>
  );
}
