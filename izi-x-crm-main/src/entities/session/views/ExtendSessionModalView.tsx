import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import type { SelectProps } from 'antd';
import dayjs from 'dayjs';
import { CalendarPlus } from 'lucide-react';
import {
  Button,
  DatePicker,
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
  Select,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import type {
  ExtendSessionModalContext,
  ExtendSessionModalErrors,
  ExtendSessionModalValues,
} from '../hooks/useExtendSessionModal';

export interface ExtendSessionModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  isTariffsLoading?: boolean;
  values: ExtendSessionModalValues;
  errors: ExtendSessionModalErrors;
  tariffOptions: NonNullable<SelectProps['options']>;
  context: ExtendSessionModalContext | null;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ExtendSessionModalValues>(
      key: K
    ) => (value: ExtendSessionModalValues[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: ExtendSessionModalErrors };
}

export function ExtendSessionModalView(props: ExtendSessionModalViewProps): ReactNode {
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
        className="sm:max-w-[720px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <CalendarPlus size={24} />
            </div>
            <div>
              <DialogTitle>{t('sessions.entity.actions.extend.title')}</DialogTitle>
              <DialogDescription>
                {t('sessions.entity.actions.extend.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6 space-y-6">
            <Field>
              <FieldLabel>{t('sessions.entity.actions.extend.fields.playerTariff')}</FieldLabel>
              <FieldContent>
                <Select
                  value={props.values.playerTariffId || undefined}
                  onChange={props.handlers.setField('playerTariffId')}
                  placeholder={t('sessions.entity.actions.extend.fields.playerTariffPlaceholder')}
                  className="w-full"
                  disabled={props.isSaving || props.isTariffsLoading}
                  loading={props.isTariffsLoading}
                  options={props.tariffOptions}
                />
              </FieldContent>
              {props.errors.playerTariffId && (
                <FieldError>{props.errors.playerTariffId}</FieldError>
              )}
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>{t('sessions.entity.actions.extend.fields.from')}</FieldLabel>
                <FieldContent>
                  <DatePicker
                    value={props.values.from}
                    onChange={(v) => {
                      if (Array.isArray(v)) return;
                      props.handlers.setField('from')(v);
                    }}
                    showTime={{ format: 'HH:mm' }}
                    className="w-full"
                    disabled={true}
                    disabledDate={(current) => {
                      if (!current || !props.values.to) return false;

                      return current.isAfter(props.values.to, 'day');
                    }}
                    disabledTime={(current) => {
                      if (!current || !props.values.from || !props.values.to) return {};
                      if (!props.values.from.isSame(props.values.to, 'day')) return {};

                      const toHour = props.values.to.hour();
                      const toMinute = props.values.to.minute();

                      return {
                        disabledHours: () => {
                          const hours: number[] = [];

                          for (let h = 0; h < 24; h++) {
                            if (h > toHour) {
                              hours.push(h);
                            }
                          }

                          return hours;
                        },
                        disabledMinutes: (selectedHour: number | null) => {
                          if (selectedHour === null) return [];
                          if (selectedHour !== toHour) return [];
                          const minutes: number[] = [];

                          for (let m = 0; m < 60; m++) {
                            if (m >= toMinute) {
                              minutes.push(m);
                            }
                          }

                          return minutes;
                        },
                      };
                    }}
                  />
                </FieldContent>
                {props.errors.from && <FieldError>{props.errors.from}</FieldError>}
              </Field>

              <Field>
                <FieldLabel>{t('sessions.entity.actions.extend.fields.to')}</FieldLabel>
                <FieldContent>
                  <DatePicker
                    value={props.values.to}
                    onChange={(v) => {
                      if (Array.isArray(v)) return;
                      props.handlers.setField('to')(v);
                    }}
                    showTime={{ format: 'HH:mm' }}
                    className="w-full"
                    disabled={props.isSaving}
                    disabledDate={(current) => {
                      if (!current || !props.context) return false;
                      const minFrom = dayjs(props.context.minFrom);
                      const from = props.values.from || minFrom;

                      return current.isBefore(from, 'day');
                    }}
                    disabledTime={(current) => {
                      if (!current || !props.context) return {};

                      const minFrom = dayjs(props.context.minFrom);
                      const from = props.values.from || minFrom;

                      if (!from.isSame(current, 'day')) return {};

                      const fromHour = from.hour();
                      const fromMinute = from.minute();

                      return {
                        disabledHours: () => {
                          const hours: number[] = [];

                          for (let h = 0; h < 24; h++) {
                            if (h < fromHour) {
                              hours.push(h);
                            }
                          }

                          return hours;
                        },
                        disabledMinutes: (selectedHour: number | null) => {
                          if (selectedHour === null) return [];
                          if (selectedHour !== fromHour) return [];
                          const minutes: number[] = [];

                          for (let m = 0; m < 60; m++) {
                            if (m <= fromMinute) {
                              minutes.push(m);
                            }
                          }

                          return minutes;
                        },
                      };
                    }}
                  />
                </FieldContent>
                {props.errors.to && <FieldError>{props.errors.to}</FieldError>}
              </Field>
            </div>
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
              {t('sessions.entity.actions.extend.submit')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
