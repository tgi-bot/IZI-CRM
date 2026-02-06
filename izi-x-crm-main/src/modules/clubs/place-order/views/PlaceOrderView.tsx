import React, { useState } from 'react';
import type { FC, RefObject } from 'react';
import { ProductCatalogView } from './ProductCatalogView';
import { CartPanelView } from './CartPanelView';
import { TariffConfigurationModalView } from './TariffConfigurationModalView';
import { Card } from '@/src/components';
import type { PlaceOrderFormState } from '../types';
import { CatalogItemType } from '../types';

interface PlaceOrderViewProps {
  form: PlaceOrderFormState;
  loading: boolean;
  canSubmit: boolean;
  needsTariffConfiguration: (tariffId: string) => Promise<boolean>;
  dialogContentRef: RefObject<HTMLDivElement>;
  clientDisabled?: boolean;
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
}

export const PlaceOrderView: FC<PlaceOrderViewProps> = ({
  form,
  loading,
  canSubmit,
  needsTariffConfiguration: _needsTariffConfiguration,
  dialogContentRef,
  clientDisabled = false,
  handlers,
}) => {
  const [tariffConfigModal, setTariffConfigModal] = useState<{
    isOpen: boolean;
    tariffId: string;
    itemIndex?: number;
    initialUsagePolicyId?: string;
    initialZoneId?: string;
    initialPurchaseMultiplier?: number;
  }>({ isOpen: false, tariffId: '' });

  const handleProductAdd = async (itemId: string, itemType: CatalogItemType) => {
    if (itemType === CatalogItemType.Tariff) {
      const needsConfig = await handlers.addItem(itemId, itemType);

      if (needsConfig === false) {
        setTariffConfigModal({ isOpen: true, tariffId: itemId });
      }
    } else {
      await handlers.addItem(itemId, itemType);
    }
  };

  const handleTariffConfigConfirm = (
    usagePolicyId: string,
    zoneId: string,
    purchaseMultiplier: number
  ) => {
    if (tariffConfigModal.itemIndex !== undefined) {
      handlers.updateItemConfiguration(
        tariffConfigModal.itemIndex,
        usagePolicyId,
        zoneId,
        purchaseMultiplier
      );
    } else {
      handlers.addItemWithConfiguration(
        tariffConfigModal.tariffId,
        CatalogItemType.Tariff,
        usagePolicyId,
        zoneId,
        purchaseMultiplier
      );
    }

    setTariffConfigModal({ isOpen: false, tariffId: '' });
  };

  return (
    <>
      <div className="w-full h-full flex flex-col" style={{ height: '100%' }}>
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 min-h-0">
          <Card className="flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 p-6">
              <ProductCatalogView
                onProductAdd={handleProductAdd}
                dialogContentRef={dialogContentRef}
                cartItems={form.items}
              />
            </div>
          </Card>

          <div className="flex flex-col min-h-0">
            <CartPanelView
              form={form}
              loading={loading}
              canSubmit={canSubmit}
              onClientChange={handlers.setClient}
              onItemCommentChange={handlers.updateItemComment}
              onRemove={handlers.removeItem}
              onClear={handlers.clearCart}
              onSubmit={handlers.submit}
              clientDisabled={clientDisabled}
              onEditTariffConfiguration={(itemIndex, tariffId) => {
                const item = form.items[itemIndex];

                setTariffConfigModal({
                  isOpen: true,
                  tariffId,
                  itemIndex,
                  initialUsagePolicyId: item.usagePolicyId,
                  initialZoneId: item.zoneId,
                  initialPurchaseMultiplier: item.purchaseMultiplier,
                });
              }}
            />
          </div>
        </div>
      </div>

      <TariffConfigurationModalView
        isOpen={tariffConfigModal.isOpen}
        tariffId={tariffConfigModal.tariffId}
        initialUsagePolicyId={tariffConfigModal.initialUsagePolicyId}
        initialZoneId={tariffConfigModal.initialZoneId}
        initialPurchaseMultiplier={tariffConfigModal.initialPurchaseMultiplier}
        isEditMode={tariffConfigModal.itemIndex !== undefined}
        onClose={() => setTariffConfigModal({ isOpen: false, tariffId: '' })}
        onConfirm={handleTariffConfigConfirm}
      />
    </>
  );
};
