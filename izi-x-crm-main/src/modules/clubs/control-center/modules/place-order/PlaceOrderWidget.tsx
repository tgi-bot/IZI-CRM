import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { PlaceOrderModalView } from '@/src/modules/clubs/place-order/views/PlaceOrderModalView';

export interface PlaceOrderWidgetApi {
  open: () => void;
}

export interface PlaceOrderWidgetProps {
  onOrderCreated: (orderId: string) => void;
  children: (api: PlaceOrderWidgetApi) => ReactNode;
}

export function PlaceOrderWidget(props: PlaceOrderWidgetProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {props.children({ open: () => setIsOpen(true) })}

      <PlaceOrderModalView
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onOrderCreated={(order) => {
          setIsOpen(false);
          props.onOrderCreated(order.id);
        }}
      />
    </>
  );
}
