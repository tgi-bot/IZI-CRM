import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { ArrowRightLeft } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
  DeviceSelect,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import type {
  SwitchSessionDeviceModalErrors,
  SwitchSessionDeviceModalValues,
} from '../hooks/useSwitchSessionDeviceModal';

export interface SwitchDeviceModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  values: SwitchSessionDeviceModalValues;
  errors: SwitchSessionDeviceModalErrors;
  excludeDeviceIds?: string[];
  clubId?: string;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof SwitchSessionDeviceModalValues>(
      key: K
    ) => (value: SwitchSessionDeviceModalValues[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: SwitchSessionDeviceModalErrors };
}

export function SwitchDeviceModalView(props: SwitchDeviceModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const dialogContentRef = useRef<HTMLDivElement>(null);

  const handleSave = () => {
    const result = props.validate();

    if (!result.ok) return;
    void props.handlers.onSave();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={(open) => !open && props.handlers.onClose()}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <ArrowRightLeft size={24} />
            </div>
            <div>
              <DialogTitle>{t('sessions.entity.actions.switch.title')}</DialogTitle>
              <DialogDescription>
                {t('sessions.entity.actions.switch.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6 space-y-6">
            <Field>
              <FieldLabel>{t('sessions.entity.actions.switch.fields.newDevice')}</FieldLabel>
              <FieldContent>
                <DeviceSelect
                  value={props.values.newDeviceId || undefined}
                  onChange={props.handlers.setField('newDeviceId')}
                  placeholder={t('sessions.entity.actions.switch.fields.newDevicePlaceholder')}
                  className="w-full"
                  disabled={props.isSaving}
                  excludeDeviceIds={props.excludeDeviceIds}
                  clubId={props.clubId}
                />
              </FieldContent>
              {props.errors.newDeviceId && <FieldError>{props.errors.newDeviceId}</FieldError>}
            </Field>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={props.handlers.onClose}
              disabled={props.isSaving}
            >
              {t('actions.cancel')}
            </Button>
            <Button type="button" variant="brand" onClick={handleSave} loading={props.isSaving}>
              {t('sessions.entity.actions.switch.submit')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
