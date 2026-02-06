import React, { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components';
import { PlaceOrderView } from './PlaceOrderView';
import { usePlaceOrder } from '../hooks/usePlaceOrder';
import type { CreateOrderMutation } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

type CreatedOrder = CreateOrderMutation['createOrder']['order'];

interface PlaceOrderModalViewProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated?: (order: CreatedOrder) => void;
}

export const PlaceOrderModalView: FC<PlaceOrderModalViewProps> = ({
  isOpen,
  onClose,
  onOrderCreated,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const {
    form,
    loading: placeOrderLoading,
    canSubmit,
    needsTariffConfiguration,
    handlers,
  } = usePlaceOrder();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const wasSubmittedRef = useRef(false);
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const loading = placeOrderLoading || isSubmitting;

  const shouldKeepOpenOnOutsideInteract = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;

    return Boolean(
      target.closest('.ant-select-dropdown') || target.closest('.ant-picker-dropdown')
    );
  };

  const createdOrderRef = useRef<CreatedOrder | null>(null);

  useEffect(() => {
    if (
      isOpen &&
      wasSubmittedRef.current &&
      form.items.length === 0 &&
      !loading &&
      form.clientId === undefined
    ) {
      wasSubmittedRef.current = false;
      if (onOrderCreated && createdOrderRef.current) {
        onOrderCreated(createdOrderRef.current);
        createdOrderRef.current = null;
      } else {
        onClose();
      }
    }
  }, [isOpen, form.items.length, form.clientId, loading, onClose, onOrderCreated]);

  const handleSubmit = async () => {
    wasSubmittedRef.current = true;
    setIsSubmitting(true);
    try {
      const order = await handlers.submit();

      if (order) {
        createdOrderRef.current = order;
        // Wait for order created callback to complete
        if (onOrderCreated) {
          await Promise.resolve(); // Allow callback to be called
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        ref={dialogContentRef}
        id="place-order-dialog"
        className="max-w-[95vw] w-full h-[90vh] max-h-[90vh] p-0 flex flex-col"
        onEscapeKeyDown={onClose}
        onInteractOutside={(event) => {
          if (shouldKeepOpenOnOutsideInteract(event.target)) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Plus size={24} />
            </div>
            <div>
              <DialogTitle>{t('placeOrder.modal.title')}</DialogTitle>
              <DialogDescription>{t('placeOrder.modal.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0 px-6 pb-6 overflow-hidden flex flex-col">
          <PlaceOrderView
            form={form}
            loading={loading}
            canSubmit={canSubmit}
            needsTariffConfiguration={needsTariffConfiguration}
            dialogContentRef={dialogContentRef}
            handlers={{
              ...handlers,
              submit: handleSubmit,
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
