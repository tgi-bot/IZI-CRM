import { useIntl } from 'react-intl';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { DocumentNode } from '@apollo/client';
import { PlusCircle, ArrowUpCircle, RefreshCw } from 'lucide-react';
import {
  CreateWarehouseReceiptDocument,
  CreateWarehouseWriteOffDocument,
  CreateWarehouseInventoryDocument,
  WarehouseOperationType,
  type CreateWarehouseReceiptInput,
  type CreateWarehouseWriteOffInput,
  type CreateWarehouseInventoryInput,
} from '@graphql/generated/graphql';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import {
  buildReceiptOrWriteoffInput,
  buildInventoryInput,
} from './warehouseOperationInputBuilders';
import {
  validateHasAnyPositiveItem,
  validateInsufficientStock,
  validateAllItemsSpecified,
  type ValidationErrorDescriptor,
} from './warehouseOperationValidation';

type WarehouseOperationInputParams = {
  clubId: string;
  reason: string;
  items: Record<string, number>;
  products?: WarehouseProductFieldsFragment[];
};

type WarehouseOperationValidationParams = {
  reason: string;
  items: Record<string, number>;
  products?: WarehouseProductFieldsFragment[];
};

type WarehouseOperationInputBuilder = (
  params: WarehouseOperationInputParams
) => CreateWarehouseReceiptInput | CreateWarehouseWriteOffInput | CreateWarehouseInventoryInput;

type WarehouseOperationValidatorRaw = (
  params: WarehouseOperationValidationParams
) => ValidationErrorDescriptor | null;

type WarehouseOperationValidator = (params: WarehouseOperationValidationParams) => string | null;

interface WarehouseOperationDefinitionBase {
  type: WarehouseOperationType;
  mutationDocument: DocumentNode;
  hasFilters: boolean;
  submitButtonIcon: ReactNode;
  quantityLimit: 'none' | 'stock';
  createInput: WarehouseOperationInputBuilder;
}

interface WarehouseOperationDefinitionRawBase extends WarehouseOperationDefinitionBase {
  getValidationError: WarehouseOperationValidatorRaw;
}

interface WarehouseOperationDefinitionRaw extends WarehouseOperationDefinitionRawBase {
  submitButtonLabelKey: MessageKey;
  successMessageKey: MessageKey;
  errorMessageKey: MessageKey;
}

export interface WarehouseOperationDefinition extends WarehouseOperationDefinitionBase {
  submitButtonLabel: string;
  successMessage: string;
  errorMessage: string;
  getValidationError: WarehouseOperationValidator;
}

const WAREHOUSE_OPERATION_DEFINITIONS_RAW: Record<
  WarehouseOperationType,
  WarehouseOperationDefinitionRaw
> = {
  [WarehouseOperationType.Receipt]: {
    type: WarehouseOperationType.Receipt,
    mutationDocument: CreateWarehouseReceiptDocument,
    hasFilters: true,
    submitButtonLabelKey: 'warehouse.receipt.actions.submit',
    submitButtonIcon: createElement(PlusCircle, { size: 16 }),
    successMessageKey: 'warehouse.receipt.success.created',
    errorMessageKey: 'warehouse.receipt.errors.unknown',
    quantityLimit: 'none',
    createInput: buildReceiptOrWriteoffInput,
    getValidationError: ({ reason, items }) => {
      if (!reason.trim()) {
        return { id: 'warehouse.receipt.errors.reasonRequired' };
      }

      if (!validateHasAnyPositiveItem(items)) {
        return { id: 'warehouse.receipt.errors.noItems' };
      }

      return null;
    },
  },
  [WarehouseOperationType.WriteOff]: {
    type: WarehouseOperationType.WriteOff,
    mutationDocument: CreateWarehouseWriteOffDocument,
    hasFilters: true,
    submitButtonLabelKey: 'warehouse.writeoff.actions.submit',
    submitButtonIcon: createElement(ArrowUpCircle, { size: 16 }),
    successMessageKey: 'warehouse.writeoff.success.created',
    errorMessageKey: 'warehouse.writeoff.errors.unknown',
    quantityLimit: 'stock',
    createInput: buildReceiptOrWriteoffInput,
    getValidationError: ({ reason, items, products }) => {
      if (!reason.trim()) {
        return { id: 'warehouse.writeoff.errors.reasonRequired' };
      }

      if (!validateHasAnyPositiveItem(items)) {
        return { id: 'warehouse.writeoff.errors.noItems' };
      }

      if (products) {
        const stockError = validateInsufficientStock(items, products);

        if (stockError) {
          return stockError;
        }
      }

      return null;
    },
  },
  [WarehouseOperationType.Inventory]: {
    type: WarehouseOperationType.Inventory,
    mutationDocument: CreateWarehouseInventoryDocument,
    hasFilters: false,
    submitButtonLabelKey: 'warehouse.inventory.actions.submit',
    submitButtonIcon: createElement(RefreshCw, { size: 16 }),
    successMessageKey: 'warehouse.inventory.success.created',
    errorMessageKey: 'warehouse.inventory.errors.unknown',
    quantityLimit: 'none',
    createInput: ({ clubId, reason, items, products }) => {
      if (!products) {
        throw new Error('Products are required for inventory operation');
      }

      return buildInventoryInput({ clubId, reason, items, products });
    },
    getValidationError: ({ reason, items, products }) => {
      if (!reason.trim()) {
        return { id: 'warehouse.inventory.errors.reasonRequired' };
      }

      if (products) {
        const allItemsError = validateAllItemsSpecified(items, products);

        if (allItemsError) {
          return allItemsError;
        }
      }

      return null;
    },
  },
  [WarehouseOperationType.Return]: {
    type: WarehouseOperationType.Return,
    mutationDocument: CreateWarehouseReceiptDocument,
    hasFilters: false,
    submitButtonLabelKey: 'warehouse.receipt.actions.submit',
    submitButtonIcon: createElement(RefreshCw, { size: 16 }),
    successMessageKey: 'warehouse.receipt.success.created',
    errorMessageKey: 'warehouse.receipt.errors.unknown',
    quantityLimit: 'none',
    createInput: () => {
      throw new Error('RETURN operation is not available through UI');
    },
    getValidationError: () => {
      throw new Error('RETURN operation is not available through UI');
    },
  },
  [WarehouseOperationType.Sale]: {
    type: WarehouseOperationType.Sale,
    mutationDocument: CreateWarehouseReceiptDocument,
    hasFilters: false,
    submitButtonLabelKey: 'warehouse.receipt.actions.submit',
    submitButtonIcon: createElement(RefreshCw, { size: 16 }),
    successMessageKey: 'warehouse.receipt.success.created',
    errorMessageKey: 'warehouse.receipt.errors.unknown',
    quantityLimit: 'none',
    createInput: () => {
      throw new Error('SALE operation is not available through UI');
    },
    getValidationError: () => {
      throw new Error('SALE operation is not available through UI');
    },
  },
};

export function useWarehouseOperationDefinition(
  type: WarehouseOperationType
): WarehouseOperationDefinition {
  const intl = useIntl();
  const raw = WAREHOUSE_OPERATION_DEFINITIONS_RAW[type];

  const getValidationError: WarehouseOperationValidator = (params) => {
    const errorDescriptor = raw.getValidationError(params);

    if (!errorDescriptor) {
      return null;
    }

    return intl.formatMessage({ id: errorDescriptor.id }, errorDescriptor.values);
  };

  return {
    type: raw.type,
    mutationDocument: raw.mutationDocument,
    hasFilters: raw.hasFilters,
    submitButtonLabel: intl.formatMessage({ id: raw.submitButtonLabelKey }),
    submitButtonIcon: raw.submitButtonIcon,
    successMessage: intl.formatMessage({ id: raw.successMessageKey }),
    errorMessage: intl.formatMessage({ id: raw.errorMessageKey }),
    quantityLimit: raw.quantityLimit,
    createInput: raw.createInput,
    getValidationError,
  };
}
