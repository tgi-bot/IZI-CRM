import { useCallback, useRef } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import * as React from 'react';
import { Input } from 'antd';
import { useIntl } from 'react-intl';
import dayjs from 'dayjs';
import { Monitor } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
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
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  DeviceSelect,
  TimePicker,
} from '@/src/components';
import type { CreateHoldFormState } from '../hooks/useCreateHoldModal';
import type { CreateHoldFormValidationErrors } from '../utils/validateCreateHoldForm';

export interface CreateHoldModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  values: Omit<CreateHoldFormState, 'errors'>;
  errors: CreateHoldFormValidationErrors;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof CreateHoldFormState>(
      key: K
    ) => (value: CreateHoldFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: CreateHoldFormValidationErrors };
}

export function CreateHoldModalView(props: CreateHoldModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const handleSave = useCallback(() => {
    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  }, [props.validate, props.handlers]);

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
              <DialogTitle>{t('controlCenter.holds.modal.createTitle')}</DialogTitle>
              <DialogDescription>
                {t('controlCenter.holds.modal.createDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>{t('controlCenter.holds.modal.fields.device')}</FieldLabel>
                  <DeviceSelect
                    value={props.values.deviceId}
                    onChange={(value) => props.handlers.setField('deviceId')(value)}
                    placeholder={t('controlCenter.holds.modal.fields.devicePlaceholder')}
                    style={{ width: '100%' }}
                    disabled={props.isSaving}
                    status={props.errors.device ? 'error' : undefined}
                  />
                  {props.errors.device && <FieldError>{props.errors.device}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel>{t('controlCenter.holds.modal.fields.reason')}</FieldLabel>
                  <Input.TextArea
                    value={props.values.reason}
                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                      props.handlers.setField('reason')(e.target.value)
                    }
                    placeholder={t('controlCenter.holds.modal.fields.reasonPlaceholder')}
                    disabled={props.isSaving}
                    status={props.errors.reason ? 'error' : undefined}
                  />
                  {props.errors.reason && <FieldError>{props.errors.reason}</FieldError>}
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>{t('controlCenter.holds.modal.fields.startDate')}</FieldLabel>
                    <DatePicker
                      value={props.values.startDate}
                      onChange={(date) => {
                        if (Array.isArray(date)) return;
                        props.handlers.setField('startDate')(date);
                      }}
                      className="w-full"
                      disabled={props.isSaving}
                      status={props.errors.startDate ? 'error' : undefined}
                      disabledDate={(current) => {
                        if (!current) return false;
                        const now = dayjs().startOf('day');

                        if (current.isBefore(now, 'day')) return true;
                        if (props.values.endDate && current.isAfter(props.values.endDate, 'day'))
                          return true;

                        return false;
                      }}
                    />
                    {props.errors.startDate && <FieldError>{props.errors.startDate}</FieldError>}
                  </Field>

                  <Field>
                    <FieldLabel>{t('controlCenter.holds.modal.fields.startTime')}</FieldLabel>
                    <TimePicker
                      value={props.values.startTime}
                      onChange={(time) => props.handlers.setField('startTime')(time)}
                      className="w-full"
                      format="HH:mm"
                      disabled={props.isSaving}
                      status={props.errors.startTime ? 'error' : undefined}
                      disabledTime={() => {
                        const now = dayjs();
                        const isToday = props.values.startDate?.isSame(now, 'day');

                        const result: {
                          disabledHours?: () => number[];
                          disabledMinutes?: (selectedHour: number | null) => number[];
                        } = {};

                        if (isToday) {
                          result.disabledHours = () => {
                            const hours: number[] = [];
                            const currentHour = now.hour();

                            for (let h = 0; h < 24; h++) {
                              if (h < currentHour) {
                                hours.push(h);
                              }
                            }

                            return hours;
                          };

                          result.disabledMinutes = (selectedHour: number | null) => {
                            if (selectedHour === null) return [];
                            const minutes: number[] = [];
                            const currentHour = now.hour();
                            const currentMinute = now.minute();

                            if (selectedHour === currentHour) {
                              for (let m = 0; m < 60; m++) {
                                if (m < currentMinute) {
                                  minutes.push(m);
                                }
                              }
                            }

                            return minutes;
                          };
                        }

                        if (
                          props.values.startDate &&
                          props.values.endDate &&
                          props.values.endTime &&
                          props.values.startDate.isSame(props.values.endDate, 'day')
                        ) {
                          const existingDisabledHours = result.disabledHours?.() ?? [];
                          const existingDisabledMinutes = result.disabledMinutes;

                          result.disabledHours = () => {
                            const hours = [...existingDisabledHours];
                            const endHour = props.values.endTime!.hour();

                            for (let h = 0; h < 24; h++) {
                              if (h > endHour && !hours.includes(h)) {
                                hours.push(h);
                              }
                            }

                            return hours;
                          };

                          result.disabledMinutes = (selectedHour: number | null) => {
                            if (selectedHour === null || !props.values.endTime) {
                              return existingDisabledMinutes?.(selectedHour) ?? [];
                            }

                            const minutes = existingDisabledMinutes?.(selectedHour) ?? [];
                            const endHour = props.values.endTime!.hour();

                            if (selectedHour === endHour) {
                              const endMinute = props.values.endTime!.minute();

                              for (let m = 0; m < 60; m++) {
                                if (m >= endMinute && !minutes.includes(m)) {
                                  minutes.push(m);
                                }
                              }
                            }

                            return minutes;
                          };
                        }

                        return result;
                      }}
                    />
                    {props.errors.startTime && <FieldError>{props.errors.startTime}</FieldError>}
                  </Field>

                  <Field>
                    <FieldLabel>{t('controlCenter.holds.modal.fields.endDate')}</FieldLabel>
                    <DatePicker
                      value={props.values.endDate}
                      onChange={(date) => {
                        if (Array.isArray(date)) return;
                        props.handlers.setField('endDate')(date);
                      }}
                      className="w-full"
                      disabled={props.isSaving}
                      status={props.errors.endDate ? 'error' : undefined}
                      disabledDate={(current) => {
                        if (!current) return false;
                        const now = dayjs().startOf('day');

                        if (current.isBefore(now, 'day')) return true;
                        if (
                          props.values.startDate &&
                          current.isBefore(props.values.startDate, 'day')
                        )
                          return true;

                        return false;
                      }}
                    />
                    {props.errors.endDate && <FieldError>{props.errors.endDate}</FieldError>}
                  </Field>

                  <Field>
                    <FieldLabel>{t('controlCenter.holds.modal.fields.endTime')}</FieldLabel>
                    <TimePicker
                      value={props.values.endTime}
                      onChange={(time) => props.handlers.setField('endTime')(time)}
                      className="w-full"
                      format="HH:mm"
                      disabled={props.isSaving}
                      status={props.errors.endTime ? 'error' : undefined}
                      disabledTime={() => {
                        const now = dayjs();
                        const isToday = props.values.endDate?.isSame(now, 'day');

                        const result: {
                          disabledHours?: () => number[];
                          disabledMinutes?: (selectedHour: number | null) => number[];
                        } = {};

                        if (isToday) {
                          result.disabledHours = () => {
                            const hours: number[] = [];
                            const currentHour = now.hour();

                            for (let h = 0; h < 24; h++) {
                              if (h < currentHour) {
                                hours.push(h);
                              }
                            }

                            return hours;
                          };

                          result.disabledMinutes = (selectedHour: number | null) => {
                            if (selectedHour === null) return [];
                            const minutes: number[] = [];
                            const currentHour = now.hour();
                            const currentMinute = now.minute();

                            if (selectedHour === currentHour) {
                              for (let m = 0; m < 60; m++) {
                                if (m < currentMinute) {
                                  minutes.push(m);
                                }
                              }
                            }

                            return minutes;
                          };
                        }

                        if (
                          props.values.startDate &&
                          props.values.endDate &&
                          props.values.startTime &&
                          props.values.startDate.isSame(props.values.endDate, 'day')
                        ) {
                          const existingDisabledHours = result.disabledHours?.() ?? [];
                          const existingDisabledMinutes = result.disabledMinutes;

                          result.disabledHours = () => {
                            const hours = [...existingDisabledHours];
                            const startHour = props.values.startTime!.hour();

                            for (let h = 0; h < 24; h++) {
                              if (h < startHour && !hours.includes(h)) {
                                hours.push(h);
                              }
                            }

                            return hours;
                          };

                          result.disabledMinutes = (selectedHour: number | null) => {
                            if (selectedHour === null || !props.values.startTime) {
                              return existingDisabledMinutes?.(selectedHour) ?? [];
                            }

                            const minutes = existingDisabledMinutes?.(selectedHour) ?? [];
                            const startHour = props.values.startTime!.hour();

                            if (selectedHour === startHour) {
                              const startMinute = props.values.startTime!.minute();

                              for (let m = 0; m < 60; m++) {
                                if (m <= startMinute && !minutes.includes(m)) {
                                  minutes.push(m);
                                }
                              }
                            }

                            return minutes;
                          };
                        }

                        return result;
                      }}
                    />
                    {props.errors.endTime && <FieldError>{props.errors.endTime}</FieldError>}
                  </Field>
                </div>
              </FieldGroup>
            </FieldSet>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {t('actions.cancel')}
            </Button>
            <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
              {props.isSaving
                ? t('controlCenter.holds.modal.actions.creating')
                : t('controlCenter.holds.modal.actions.create')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
