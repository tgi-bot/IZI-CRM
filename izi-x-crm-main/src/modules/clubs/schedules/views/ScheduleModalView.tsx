import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import type { Dayjs } from 'dayjs';
import { Clock, Calendar, Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  DatePicker,
  ToggleButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
  FieldDescription,
  FieldContent,
  FieldError,
  TimePicker,
} from '@/src/components';
import dayjs from 'dayjs';
import type { ScheduleFormState, TimeIntervalUI } from '../hooks/useScheduleModal';
import { getDayOfWeekShortLabelKey, numberToDayOfWeek } from '@/src/components';

type ScheduleFormValues = Omit<ScheduleFormState, 'errors'>;

export interface ScheduleModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  isSaving: boolean;
  mode: 'create' | 'edit' | 'view';
  values: ScheduleFormValues;
  errors: {
    name?: string;
    daysOfWeek?: string;
    timeIntervals?: string;
  };
  validate: () =>
    | { ok: true }
    | { ok: false; errors: { name?: string; daysOfWeek?: string; timeIntervals?: string } };
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ScheduleFormState>(key: K) => (value: ScheduleFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
}

const DAY_IDS = [1, 2, 3, 4, 5, 6, 0];

export function ScheduleModalView(props: ScheduleModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const handleSave = () => {
    if (props.readOnly) return;

    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  const toggleDay = (dayId: number, pressed: boolean) => {
    if (props.readOnly) return;
    const currentDays = props.values.daysOfWeek || [];
    const newDays = pressed
      ? [...currentDays, dayId].filter((d, idx, arr) => arr.indexOf(d) === idx)
      : currentDays.filter((d) => d !== dayId);

    props.handlers.setField('daysOfWeek')(newDays);
  };

  const addTimeInterval = () => {
    if (props.readOnly) return;
    const newIntervals = [
      ...props.values.timeIntervals,
      { from: '00:00', to: '23:59' } as TimeIntervalUI,
    ];

    props.handlers.setField('timeIntervals')(newIntervals);
  };

  const updateTimeInterval = (idx: number, field: 'from' | 'to', value: Dayjs | null) => {
    if (props.readOnly) return;
    const newIntervals = [...props.values.timeIntervals];

    newIntervals[idx] = {
      ...newIntervals[idx],
      [field]: value ? value.format('HH:mm') : '',
    };
    props.handlers.setField('timeIntervals')(newIntervals);
  };

  const removeTimeInterval = (idx: number) => {
    if (props.readOnly) return;
    const newIntervals = props.values.timeIntervals.filter((_, i) => i !== idx);

    props.handlers.setField('timeIntervals')(newIntervals);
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
              <Clock size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('schedules.modal.createTitle')
                  : props.mode === 'edit'
                    ? t('schedules.modal.editTitle')
                    : t('schedules.modal.viewTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('schedules.modal.createDescription')
                  : props.mode === 'edit'
                    ? t('schedules.modal.editDescription')
                    : t('schedules.modal.viewDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="px-6 pb-4">
            {/* Предупреждение о редактировании расписания */}
            {props.mode === 'edit' && !props.readOnly && (
              <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg mb-4">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                    Внимание: редактирование расписания
                  </p>
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    Изменения расписания затронут все тарифы, политики продаж и использования,
                    которые используют это расписание. Если это нежелательно – архивируйте текущее
                    расписание и создайте новое.
                  </p>
                </div>
              </div>
            )}

            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>
                    {t('schedules.modal.fields.name')} <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    value={props.values.name}
                    onChange={(e) => props.handlers.setField('name')(e.target.value)}
                    placeholder={t('schedules.modal.fields.namePlaceholder')}
                    disabled={props.readOnly}
                    status={props.errors.name ? 'error' : undefined}
                  />
                  {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6 space-y-6">
            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t('schedules.modal.fields.daysOfWeek')} <span className="text-destructive">*</span>
              </FieldLegend>
              <FieldDescription>
                {t('schedules.modal.fields.daysOfWeekDescription')}
              </FieldDescription>
              <FieldGroup>
                <Field>
                  <FieldContent>
                    <div className="flex flex-wrap gap-2">
                      {DAY_IDS.map((dayId) => {
                        const dayOfWeek = numberToDayOfWeek(dayId);
                        const labelKey = getDayOfWeekShortLabelKey(dayOfWeek);
                        const isPressed = props.values.daysOfWeek?.includes(dayId) ?? false;

                        return (
                          <ToggleButton
                            key={dayId}
                            pressed={isPressed}
                            onPressedChange={(pressed) => toggleDay(dayId, pressed)}
                            disabled={props.readOnly}
                            size="icon"
                            className="w-12 h-12 font-bold"
                          >
                            {t(labelKey)}
                          </ToggleButton>
                        );
                      })}
                    </div>
                  </FieldContent>
                  {props.errors.daysOfWeek && <FieldError>{props.errors.daysOfWeek}</FieldError>}
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {t('schedules.modal.fields.timeIntervals')}{' '}
                <span className="text-destructive">*</span>
              </FieldLegend>
              <FieldDescription>
                {props.values.timeIntervals.length === 0 && (
                  <span className="italic">
                    {t('schedules.modal.fields.timeIntervalsDescription')}
                  </span>
                )}
              </FieldDescription>
              <FieldGroup>
                <Field>
                  <FieldContent>
                    <div className="space-y-3">
                      {props.values.timeIntervals.map((interval, idx) => {
                        const fromTime = interval.from ? dayjs(interval.from, 'HH:mm') : null;
                        const toTime = interval.to ? dayjs(interval.to, 'HH:mm') : null;

                        return (
                          <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
                            <TimePicker
                              value={fromTime}
                              onChange={(value) => updateTimeInterval(idx, 'from', value)}
                              placeholder={t('schedules.modal.fields.timeIntervalFromPlaceholder')}
                              className="w-full"
                              disabled={props.readOnly}
                              format="HH:mm"
                              showNow={false}
                              disabledTime={() => {
                                if (!toTime) return {};

                                return {
                                  disabledHours: () => {
                                    const hours: number[] = [];

                                    for (let h = 0; h < 24; h++) {
                                      const testTime = dayjs().hour(h).minute(0).second(0);

                                      if (
                                        testTime.isAfter(toTime, 'minute') ||
                                        testTime.isSame(toTime, 'minute')
                                      ) {
                                        hours.push(h);
                                      }
                                    }

                                    return hours;
                                  },
                                  disabledMinutes: (selectedHour: number | null) => {
                                    if (selectedHour === null || !toTime) return [];
                                    const minutes: number[] = [];
                                    const toHour = toTime.hour();

                                    if (selectedHour === toHour) {
                                      for (let m = 0; m < 60; m++) {
                                        const testTime = dayjs()
                                          .hour(selectedHour)
                                          .minute(m)
                                          .second(0);

                                        if (
                                          testTime.isAfter(toTime, 'minute') ||
                                          testTime.isSame(toTime, 'minute')
                                        ) {
                                          minutes.push(m);
                                        }
                                      }
                                    }

                                    return minutes;
                                  },
                                };
                              }}
                            />
                            <TimePicker
                              value={toTime}
                              onChange={(value) => updateTimeInterval(idx, 'to', value)}
                              placeholder={t('schedules.modal.fields.timeIntervalToPlaceholder')}
                              className="w-full"
                              disabled={props.readOnly}
                              format="HH:mm"
                              showNow={false}
                              disabledTime={() => {
                                if (!fromTime) return {};

                                return {
                                  disabledHours: () => {
                                    const hours: number[] = [];

                                    for (let h = 0; h < 24; h++) {
                                      const testTime = dayjs().hour(h).minute(0).second(0);

                                      if (
                                        testTime.isBefore(fromTime, 'minute') ||
                                        testTime.isSame(fromTime, 'minute')
                                      ) {
                                        hours.push(h);
                                      }
                                    }

                                    return hours;
                                  },
                                  disabledMinutes: (selectedHour: number | null) => {
                                    if (selectedHour === null || !fromTime) return [];
                                    const minutes: number[] = [];
                                    const fromHour = fromTime.hour();

                                    if (selectedHour === fromHour) {
                                      for (let m = 0; m < 60; m++) {
                                        const testTime = dayjs()
                                          .hour(selectedHour)
                                          .minute(m)
                                          .second(0);

                                        if (
                                          testTime.isBefore(fromTime, 'minute') ||
                                          testTime.isSame(fromTime, 'minute')
                                        ) {
                                          minutes.push(m);
                                        }
                                      }
                                    }

                                    return minutes;
                                  },
                                };
                              }}
                            />
                            {!props.readOnly && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeTimeInterval(idx)}
                                className="p-3 bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 rounded-xl text-destructive transition-all"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                      {!props.readOnly && (
                        <button
                          type="button"
                          onClick={addTimeInterval}
                          className="w-full p-3 bg-background border-2 border-dashed border-border hover:border-primary rounded-xl text-muted-foreground hover:text-primary transition-all flex items-center justify-center gap-2 text-sm font-medium"
                        >
                          <Plus className="h-4 w-4" />
                          {t('schedules.modal.actions.addInterval')}
                        </button>
                      )}
                    </div>
                  </FieldContent>
                  {props.errors.timeIntervals && (
                    <FieldError>{props.errors.timeIntervals}</FieldError>
                  )}
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t('schedules.modal.fields.includedDates')}
              </FieldLegend>
              <FieldDescription>
                {t('schedules.modal.fields.includedDatesDescription')}
              </FieldDescription>
              <FieldGroup>
                <Field>
                  <FieldContent>
                    <DatePicker
                      multiple
                      value={
                        props.values.includedDates && props.values.includedDates.length > 0
                          ? props.values.includedDates.map((d) => dayjs(d))
                          : []
                      }
                      onChange={(dates) => {
                        const list = Array.isArray(dates) ? dates : dates ? [dates] : [];

                        props.handlers.setField('includedDates')(
                          list.map((d) => (d ? d.format('YYYY-MM-DD') : '')).filter(Boolean)
                        );
                      }}
                      placeholder={t('schedules.modal.fields.includedDatesPlaceholder')}
                      className="w-full"
                      disabled={props.readOnly}
                    />
                  </FieldContent>
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t('schedules.modal.fields.excludedDates')}
              </FieldLegend>
              <FieldDescription>
                {t('schedules.modal.fields.excludedDatesDescription')}
              </FieldDescription>
              <FieldGroup>
                <Field>
                  <FieldContent>
                    <DatePicker
                      multiple
                      value={
                        props.values.excludedDates && props.values.excludedDates.length > 0
                          ? props.values.excludedDates.map((d) => dayjs(d))
                          : []
                      }
                      onChange={(dates) => {
                        const list = Array.isArray(dates) ? dates : dates ? [dates] : [];

                        props.handlers.setField('excludedDates')(
                          list.map((d) => (d ? d.format('YYYY-MM-DD') : '')).filter(Boolean)
                        );
                      }}
                      placeholder={t('schedules.modal.fields.excludedDatesPlaceholder')}
                      className="w-full"
                      disabled={props.readOnly}
                    />
                  </FieldContent>
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>{t('schedules.modal.fields.validFrom')}</FieldLabel>
                  <FieldContent>
                    <DatePicker
                      value={props.values.validFrom ? dayjs(props.values.validFrom) : null}
                      onChange={(date) => {
                        const d = Array.isArray(date) ? date[0] : date;

                        props.handlers.setField('validFrom')(d ? d.format('YYYY-MM-DD') : null);
                      }}
                      placeholder={t('schedules.modal.fields.validFromPlaceholder')}
                      className="w-full"
                      disabled={props.readOnly}
                      disabledDate={(current) => {
                        if (!current) return false;

                        if (props.values.validUntil) {
                          return current.isAfter(dayjs(props.values.validUntil), 'day');
                        }

                        return false;
                      }}
                    />
                  </FieldContent>
                </Field>
                <Field>
                  <FieldLabel>{t('schedules.modal.fields.validUntil')}</FieldLabel>
                  <FieldContent>
                    <DatePicker
                      value={props.values.validUntil ? dayjs(props.values.validUntil) : null}
                      onChange={(date) => {
                        const d = Array.isArray(date) ? date[0] : date;

                        props.handlers.setField('validUntil')(d ? d.format('YYYY-MM-DD') : null);
                      }}
                      placeholder={t('schedules.modal.fields.validUntilPlaceholder')}
                      className="w-full"
                      disabled={props.readOnly}
                      disabledDate={(current) => {
                        if (!current) return false;

                        if (props.values.validFrom) {
                          return current.isBefore(dayjs(props.values.validFrom), 'day');
                        }

                        return false;
                      }}
                    />
                  </FieldContent>
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {t('actions.cancel')}
            </Button>

            {!props.readOnly && (
              <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
                {props.isSaving ? t('common.loading') : t('schedules.modal.actions.save')}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
