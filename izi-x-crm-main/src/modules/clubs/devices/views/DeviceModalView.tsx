import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { Input } from 'antd';
import { useIntl } from 'react-intl';
import { Monitor } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { ZonesSelect } from '@/src/components';
import type { DeviceFormState } from '../hooks/useDeviceModal';
import type { DeviceFormValidationErrors } from '../utils/validateDeviceForm';

export interface DeviceModalViewProps {
  isOpen: boolean;
  readOnly?: boolean;
  isSaving: boolean;
  values: Omit<DeviceFormState, 'errors'>;
  errors: DeviceFormValidationErrors;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof DeviceFormState>(key: K) => (value: DeviceFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: DeviceFormValidationErrors };
}
export function DeviceModalView(props: DeviceModalViewProps): ReactNode {
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const handleSave = () => {
    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Monitor size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.readOnly ? t('devices.modal.viewTitle') : t('devices.modal.editTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.readOnly
                  ? t('devices.modal.viewDescription')
                  : t('devices.modal.editDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="px-6 pb-4">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>
                    {t('devices.modal.fields.name')} <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    value={props.values.name}
                    onChange={(e) => props.handlers.setField('name')(e.target.value)}
                    placeholder={intl.formatMessage(
                      { id: 'devices.modal.fields.namePlaceholder' },
                      { maxLength: 3 }
                    )}
                    status={props.errors.name ? 'error' : undefined}
                    maxLength={3}
                    showCount
                    disabled={props.readOnly}
                  />
                  {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel>{t('devices.modal.fields.zone')}</FieldLabel>
                  <ZonesSelect
                    clubId={clubId}
                    value={props.values.zoneId}
                    onChange={(value) => props.handlers.setField('zoneId')(value)}
                    placeholder={t('devices.modal.fields.zonePlaceholder')}
                    allowClear
                    style={{ width: '100%' }}
                    disabled={props.readOnly}
                  />
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {props.readOnly ? t('common.close') : t('actions.cancel')}
            </Button>

            {!props.readOnly && (
              <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
                {props.isSaving ? t('common.loading') : t('devices.modal.actions.save')}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
