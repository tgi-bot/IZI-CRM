import React from 'react';
import type { FC } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Field,
  FieldLabel,
  FieldError,
  NumberInput,
} from '@/src/components';
import { Input, Select } from 'antd';
import type { ScheduleFieldsFragment } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';

interface WidgetConfigFormProps {
  name: string;
  nameError?: string;
  onNameChange: (name: string) => void;
  schedules: ScheduleFieldsFragment[];
  selectedScheduleId: string | null;
  scheduleError?: string;
  onScheduleSelect: (id: string | null) => void;
  rotationSeconds: number | null;
  rotationSecondsError?: string;
  onRotationSecondsChange: (value: number | undefined) => void;
  onSave: () => void;
  isSaving: boolean;
  isUploadingMedia?: boolean;
}

export const WidgetConfigForm: FC<WidgetConfigFormProps> = ({
  name,
  nameError,
  onNameChange,
  schedules,
  selectedScheduleId,
  scheduleError,
  onScheduleSelect,
  rotationSeconds,
  rotationSecondsError,
  onRotationSecondsChange,
  onSave,
  isSaving,
  isUploadingMedia = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <Card className="bg-card/60 border-border sticky top-24">
      <CardHeader>
        <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
          {t('banners.form.configuration')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 mb-8">
          <Field>
            <FieldLabel htmlFor="config-name" className="w-full">
              {t('banners.form.fields.name')}
              <span className="text-destructive">*</span>
            </FieldLabel>
            <Input
              id="config-name"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder={t('banners.form.fields.namePlaceholder')}
              required
              status={nameError ? 'error' : undefined}
            />
            {nameError && <FieldError>{nameError}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="schedule-select" className="w-full">
              {t('banners.form.fields.schedule')}
              <span className="text-destructive">*</span>
            </FieldLabel>
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              value={selectedScheduleId || undefined}
              onChange={(value) => onScheduleSelect(value)}
              placeholder={t('banners.form.fields.schedulePlaceholder')}
              options={schedules.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
              style={{ width: '100%' }}
              allowClear
              status={scheduleError ? 'error' : undefined}
            />
            {scheduleError && <FieldError>{scheduleError}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="rotation-seconds" className="w-full">
              {t('banners.form.fields.rotationSeconds')}
              <span className="text-destructive">*</span>
            </FieldLabel>
            <NumberInput
              id="rotation-seconds"
              value={rotationSeconds ?? undefined}
              onChange={onRotationSecondsChange}
              placeholder={t('banners.form.fields.rotationSecondsPlaceholder')}
              min={1}
              max={999999}
              status={rotationSecondsError ? 'error' : undefined}
            />
            {rotationSecondsError && <FieldError>{rotationSecondsError}</FieldError>}
          </Field>
        </div>
        <Button
          className="w-full"
          size="lg"
          onClick={onSave}
          disabled={isSaving || isUploadingMedia}
          variant="brand"
        >
          {isSaving || isUploadingMedia
            ? t('banners.form.actions.save') + '...'
            : t('banners.form.actions.save')}
        </Button>
      </CardContent>
    </Card>
  );
};
