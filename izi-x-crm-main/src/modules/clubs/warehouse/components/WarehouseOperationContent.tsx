import React from 'react';
import type { FC } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Alert, AlertDescription, AppLoading } from '@/src/components';
import { ProductStockList } from './ProductStockList';
import { WarehouseOperationForm } from './WarehouseOperationForm';
import { WarehouseOperationStickyLayout } from './WarehouseOperationStickyLayout';
import type { WarehouseOperationDefinition } from '../config/warehouseOperationDefinitions';
import type { useWarehouseProducts } from '../hooks/useWarehouseProducts';
import type { useWarehouseOperation } from '../hooks/useWarehouseOperation';

type ProductsReturn = ReturnType<typeof useWarehouseProducts>;
type OperationReturn = ReturnType<typeof useWarehouseOperation>;
type WarehouseOperationViewProps = Omit<ProductsReturn, 'filters'> & OperationReturn;

export interface WarehouseOperationContentProps extends WarehouseOperationViewProps {
  config: WarehouseOperationDefinition;
}
export const WarehouseOperationContent: FC<WarehouseOperationContentProps> = ({
  products,
  pagination,
  loading = false,
  onPageChange,
  items,
  reason,
  error,
  isSubmitting,
  setItemQuantity,
  setReason,
  submit,
  clearError,
  config,
}) => {
  const intl = useIntl();

  const maxQuantity =
    config.quantityLimit === 'stock' ? (product: (typeof products)[0]) => product.stock : undefined;

  return (
    <WarehouseOperationStickyLayout
      footer={
        <>
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="flex-1 flex items-center justify-between">
                <span>{error}</span>
                <button
                  onClick={clearError}
                  className="ml-4 h-6 w-6 text-destructive hover:text-destructive/80"
                  aria-label={intl.formatMessage({ id: 'common.close' })}
                >
                  ×
                </button>
              </AlertDescription>
            </Alert>
          )}

          <WarehouseOperationForm
            reason={reason}
            setReason={setReason}
            submit={submit}
            isLoading={isSubmitting}
            submitButtonLabel={config.submitButtonLabel}
            submitButtonIcon={config.submitButtonIcon}
            disabled={isSubmitting}
          />
        </>
      }
    >
      {loading ? (
        <AppLoading fullscreen={false} />
      ) : (
        <ProductStockList
          products={products}
          pagination={pagination}
          loading={loading}
          onPageChange={onPageChange}
          items={items}
          setItemQuantity={setItemQuantity}
          maxQuantity={maxQuantity}
          disabled={isSubmitting}
        />
      )}
    </WarehouseOperationStickyLayout>
  );
};
