import React from 'react';
import type { FC } from 'react';
import { AppLoading } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useControlCenter } from './hooks/useControlCenter';
import { useControlCenterViewModel } from './hooks/useControlCenterViewModel';
import { ControlCenterView } from './views/ControlCenterView';
import { CreateHoldWidget } from './modules/create-hold/CreateHoldWidget';
import { SessionBookingWidget } from './modules/session-booking/SessionBookingWidget';
import { PlaceOrderWidget } from './modules/place-order/PlaceOrderWidget';

interface ControlCenterWidgetsRenderProps {
  booking: { open: () => void; openWithDevice: (deviceId: string) => void };
  placeOrder: { open: () => void };
  createHold: { open: (deviceId: string) => void };
}

function ControlCenterWidgets(props: {
  onOrderCreated: (orderId: string) => void;
  children: (renderProps: ControlCenterWidgetsRenderProps) => React.ReactNode;
}) {
  return (
    <CreateHoldWidget>
      {(createHold) => (
        <SessionBookingWidget>
          {(booking) => (
            <PlaceOrderWidget onOrderCreated={props.onOrderCreated}>
              {(placeOrder) => props.children({ createHold, booking, placeOrder })}
            </PlaceOrderWidget>
          )}
        </SessionBookingWidget>
      )}
    </CreateHoldWidget>
  );
}

const ControlCenterContent: FC = () => {
  const controlCenter = useControlCenter();

  const viewModel = useControlCenterViewModel({
    selectedDate: controlCenter.selectedDate,
    dateNavigation: controlCenter.dateNavigation,
  });

  return (
    <ControlCenterWidgets onOrderCreated={viewModel.handlers.onOrderCreated}>
      {({ booking, placeOrder, createHold }) => (
        <ControlCenterView
          currentTime={controlCenter.currentTime}
          selectedDate={controlCenter.selectedDate}
          dateTimeRange={controlCenter.dateTimeRange}
          devices={controlCenter.devices}
          zones={controlCenter.zones}
          holds={controlCenter.holds}
          holdsLoading={controlCenter.holdsLoading}
          sessions={controlCenter.sessions}
          sessionsLoading={controlCenter.sessionsLoading}
          deviceStates={controlCenter.deviceStates}
          timelineRef={viewModel.timelineRef}
          t={viewModel.t}
          handlers={{
            ...viewModel.handlers,
            onOpenBooking: booking.open,
            onOpenPlaceOrder: placeOrder.open,
            onCreateHold: (deviceId) => createHold.open(deviceId),
            onDeviceClick: booking.openWithDevice,
          }}
        />
      )}
    </ControlCenterWidgets>
  );
};

export const ControlCenter: FC = () => {
  return (
    <PageContent scrollable={false}>
      <React.Suspense fallback={<AppLoading fullscreen={false} />}>
        <ControlCenterContent />
      </React.Suspense>
    </PageContent>
  );
};
