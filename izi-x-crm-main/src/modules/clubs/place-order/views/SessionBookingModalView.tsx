import { useRef } from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  FieldError,
  DeviceSelect,
  DatePicker,
  ClientSelect,
} from '@/src/components';
import { Button } from '@/src/components';
import { Play, Calendar, ArrowRight } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { PlaceOrderView } from '@/src/modules/clubs/place-order/views/PlaceOrderView';
import type { BookingMode, PlaceOrderFormState } from '@/src/modules/clubs/place-order/types';
import { CatalogItemType } from '@/src/modules/clubs/place-order/types';

interface SessionBookingModalViewProps {
  isOpen: boolean;
  onClose: () => void;

  values: {
    clientId: string | null;
    bookingMode: BookingMode;
    startAt: Dayjs | null;
    deviceId: string | null;
  };
  errors: {
    clientId?: string;
    deviceId?: string;
    startAt?: string;
  };
  options: {
    deviceZoneId: string | null;
    sessions?: import('@graphql/generated/graphql').SessionFieldsFragment[];
    holds?: import('@graphql/generated/graphql').DeviceHoldFieldsFragment[];
    currentTime?: Date;
  };
  handlers: {
    setBookingMode: (mode: BookingMode) => void;
    setStartAt: (value: Dayjs | null) => void;
    setClientId: (value: string | null) => void;
    setDeviceId: (value: string | null) => void;
    onGoToPlaceOrder: () => void;
  };
  validate: () =>
    | { ok: true }
    | { ok: false; errors: { clientId?: string; deviceId?: string; startAt?: string } };
  meta: {
    showPlaceOrder?: boolean;
  };
  placeOrder: {
    form: PlaceOrderFormState;
    loading: boolean;
    canSubmit: boolean;
    needsTariffConfiguration: (tariffId: string) => Promise<boolean>;
    handlers: {
      addItem: (itemId: string, itemType: CatalogItemType) => Promise<boolean>;
      addItemWithConfiguration: (
        itemId: string,
        itemType: CatalogItemType,
        usagePolicyId?: string,
        zoneId?: string,
        purchaseMultiplier?: number
      ) => void;
      removeItem: (itemIndex: number) => void;
      updateQuantity: (itemId: string, itemType: CatalogItemType, quantity: number) => void;
      setClient: (clientId: string | undefined) => void;
      setComment: (comment: string) => void;
      updateItemComment: (itemIndex: number, comment: string) => void;
      updateItemConfiguration: (
        itemIndex: number,
        usagePolicyId: string,
        zoneId: string,
        purchaseMultiplier: number
      ) => void;
      clearCart: () => void;
      submit: () => void;
    };
  };
  renderPaymentModal?: ReactNode;
}

export const SessionBookingModalView: FC<SessionBookingModalViewProps> = (props) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const dialogContentRef = useRef<HTMLDivElement>(null);

  const shouldKeepOpenOnOutsideInteract = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;

    return Boolean(
      target.closest('.ant-select-dropdown') || target.closest('.ant-picker-dropdown')
    );
  };

  if (props.meta.showPlaceOrder) {
    return (
      <>
        <Dialog
          open={props.isOpen}
          onOpenChange={(open) => {
            if (!open) props.onClose();
          }}
        >
          <DialogContent
            ref={dialogContentRef}
            id="place-order-dialog"
            className="max-w-[95vw] w-full h-[90vh] max-h-[90vh] p-0 flex flex-col"
            onEscapeKeyDown={props.onClose}
            onInteractOutside={(event) => {
              if (shouldKeepOpenOnOutsideInteract(event.target)) {
                event.preventDefault();
              }
            }}
          >
            <DialogHeader className="px-6 pt-6 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
                  <Calendar size={24} />
                </div>
                <div>
                  <DialogTitle>{t('placeOrder.booking.modal.title')}</DialogTitle>
                  <DialogDescription>{t('placeOrder.booking.modal.description')}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="flex-1 min-h-0 px-6 pb-6 overflow-hidden flex flex-col">
              <PlaceOrderView
                form={props.placeOrder.form}
                loading={props.placeOrder.loading}
                canSubmit={props.placeOrder.canSubmit}
                needsTariffConfiguration={props.placeOrder.needsTariffConfiguration}
                dialogContentRef={dialogContentRef}
                clientDisabled={true}
                handlers={props.placeOrder.handlers}
              />
            </div>
          </DialogContent>
        </Dialog>
        {props.renderPaymentModal}
      </>
    );
  }

  return (
    <>
      <Dialog
        open={props.isOpen}
        onOpenChange={(open) => {
          if (!open) props.onClose();
        }}
      >
        <DialogContent
          ref={dialogContentRef}
          id="place-order-dialog"
          className="sm:max-w-[500px] p-0 flex flex-col"
          onEscapeKeyDown={props.onClose}
          onInteractOutside={(event) => {
            if (shouldKeepOpenOnOutsideInteract(event.target)) {
              event.preventDefault();
            }
          }}
        >
          <DialogHeader className="px-6 pt-6 pb-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
                <Calendar size={24} />
              </div>
              <div>
                <DialogTitle>{t('placeOrder.booking.modal.title')}</DialogTitle>
                <DialogDescription>{t('placeOrder.booking.modal.description')}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 px-6 pb-6 overflow-hidden flex flex-col">
            <div className="space-y-6">
              <div className="flex flex-col items-center">
                <div className="flex gap-3 justify-center">
                  <Button
                    type="button"
                    variant={props.values.bookingMode === 'playNow' ? 'brand' : 'outline'}
                    onClick={() => {
                      props.handlers.setBookingMode(
                        props.values.bookingMode === 'playNow' ? 'chooseTime' : 'playNow'
                      );
                    }}
                    className="min-w-[140px]"
                  >
                    <Play className="w-4 h-4" />
                    {t('placeOrder.booking.mode.playNow')}
                  </Button>

                  <Button
                    type="button"
                    variant={props.values.bookingMode === 'chooseTime' ? 'brand' : 'outline'}
                    onClick={() => {
                      props.handlers.setBookingMode(
                        props.values.bookingMode === 'chooseTime' ? 'playNow' : 'chooseTime'
                      );
                    }}
                    className="min-w-[140px]"
                  >
                    <Calendar className="w-4 h-4" />
                    {t('placeOrder.booking.mode.chooseTime')}
                  </Button>
                </div>
              </div>

              {props.values.bookingMode === 'chooseTime' && (
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-[300px] flex flex-col space-y-2">
                    <label className="text-sm font-semibold text-foreground text-start">
                      {t('placeOrder.booking.fields.startAt')}
                      <span className="text-destructive ml-1">*</span>
                    </label>
                    <DatePicker
                      showTime={{ format: 'HH:mm' }}
                      value={props.values.startAt}
                      onChange={(date) => {
                        if (Array.isArray(date)) return;
                        props.handlers.setStartAt(date);
                      }}
                      placeholder={t('placeOrder.booking.fields.startAtPlaceholder')}
                      className="w-[300px]"
                      format="YYYY-MM-DD HH:mm"
                      status={props.errors.startAt ? 'error' : undefined}
                      disabledDate={(current) => {
                        if (!current) return false;

                        return current.isBefore(dayjs().startOf('day'));
                      }}
                      disabledTime={(selectedDate) => {
                        if (!selectedDate) return {};
                        const now = dayjs();
                        const isToday = selectedDate.isSame(now, 'day');

                        if (!isToday) return {};

                        return {
                          disabledHours: () => {
                            const hours: number[] = [];
                            const currentHour = now.hour();

                            for (let h = 0; h < 24; h++) {
                              if (h < currentHour) {
                                hours.push(h);
                              }
                            }

                            return hours;
                          },
                          disabledMinutes: (selectedHour: number | null) => {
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
                          },
                        };
                      }}
                    />
                    {props.errors.startAt && (
                      <FieldError className="text-center">{props.errors.startAt}</FieldError>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col items-center space-y-3">
                <div className="w-[300px] flex flex-col space-y-3">
                  <label className="text-sm font-semibold text-foreground text-start">
                    {t('placeOrder.booking.fields.client')}
                    <span className="text-destructive ml-1">*</span>
                  </label>
                  <ClientSelect
                    value={props.values.clientId ?? undefined}
                    onChange={(value) => props.handlers.setClientId(value ? String(value) : null)}
                    placeholder={t('placeOrder.booking.fields.clientPlaceholder')}
                    allowClear
                    style={{ width: '300px' }}
                    status={props.errors.clientId ? 'error' : undefined}
                  />
                  {props.errors.clientId && (
                    <FieldError className="text-center">{props.errors.clientId}</FieldError>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center space-y-3">
                <div className="w-[300px] flex flex-col space-y-3">
                  <label className="text-sm font-semibold text-foreground text-start">
                    {t('placeOrder.booking.fields.device')}
                    <span className="text-destructive ml-1">*</span>
                  </label>
                  <DeviceSelect
                    value={props.values.deviceId ?? undefined}
                    onChange={(value) => props.handlers.setDeviceId(value ? String(value) : null)}
                    placeholder={t('placeOrder.booking.fields.devicePlaceholder')}
                    allowClear
                    style={{ width: '300px' }}
                    status={props.errors.deviceId ? 'error' : undefined}
                    sessions={props.options.sessions}
                    holds={props.options.holds}
                    currentTime={props.options.currentTime}
                  />
                  {props.errors.deviceId && (
                    <FieldError className="text-center">{props.errors.deviceId}</FieldError>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center space-y-3 w-full">
                <Button
                  type="button"
                  variant="brand"
                  onClick={props.handlers.onGoToPlaceOrder}
                  className="w-full max-w-[300px]"
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  {t('placeOrder.booking.selectTariffAndDuration')}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {props.renderPaymentModal}
    </>
  );
};
