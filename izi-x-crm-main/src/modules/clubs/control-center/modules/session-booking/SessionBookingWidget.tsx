import React from 'react';
import type { ReactNode } from 'react';
import { useSessionBookingModal } from '@/src/modules/clubs/place-order/hooks/useSessionBookingModal';
import { SessionBookingModalView } from '@/src/modules/clubs/place-order/views/SessionBookingModalView';

export interface SessionBookingWidgetApi {
  open: () => void;
  openWithDevice: (deviceId: string) => void;
}

export interface SessionBookingWidgetProps {
  children: (api: SessionBookingWidgetApi) => ReactNode;
}

export function SessionBookingWidget(props: SessionBookingWidgetProps): ReactNode {
  const useBooking = useSessionBookingModal({
    onBooked: () => {
      // Refetch sessions after booking
      // Apollo will automatically refetch due to refetchQueries in mutations
    },
  });

  return (
    <>
      {props.children({
        open: useBooking.handlers.open,
        openWithDevice: useBooking.handlers.openWithDevice,
      })}

      <SessionBookingModalView
        isOpen={useBooking.meta.isOpen}
        onClose={useBooking.handlers.close}
        values={useBooking.values}
        errors={useBooking.errors}
        options={useBooking.options}
        validate={useBooking.validate}
        meta={useBooking.meta}
        placeOrder={useBooking.placeOrder}
        handlers={useBooking.handlers}
        renderPaymentModal={useBooking.renderPaymentModal}
      />
      <useBooking.ShiftOpenConfirmDialog />
    </>
  );
}
