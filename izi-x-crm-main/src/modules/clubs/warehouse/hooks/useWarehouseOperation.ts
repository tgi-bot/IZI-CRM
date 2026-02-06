import { useState, useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from '@/src/components';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';
import { useWarehouseOperationDefinition } from '../config/warehouseOperationDefinitions';
import { type WarehouseOperationType } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';

export interface UseWarehouseOperationParams {
  clubId: string;
  operationType: WarehouseOperationType;
  products?: WarehouseProductFieldsFragment[];
  onSuccess?: () => void;
}
export function useWarehouseOperation({
  clubId,
  operationType,
  products,
  onSuccess,
}: UseWarehouseOperationParams) {
  const navigate = useNavigate();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const definition = useWarehouseOperationDefinition(operationType);
  const [items, setItems] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [mutation, { loading: isSubmitting }] = useMutation(definition.mutationDocument);

  const validate = useCallback((): boolean => {
    const errorMessage = definition.getValidationError({
      reason,
      items,
      products,
    });

    if (errorMessage) {
      setError(errorMessage);

      return false;
    }

    return true;
  }, [reason, items, definition, products]);

  const submit = useCallback(async () => {
    setError(null);
    if (!validate()) {
      return;
    }

    const input = definition.createInput({ clubId, reason, items, products });

    await mutation({
      variables: { input },
    });

    setItems({});
    setReason('');

    snackbar.success(definition.successMessage);

    if (onSuccess) {
      onSuccess();
    } else {
      navigate(`/clubs/${clubId}/warehouse-history`);
    }
  }, [items, reason, clubId, mutation, validate, definition, products, onSuccess, navigate, intl]);

  const setItemQuantity = useCallback((productId: string, quantity: number | undefined) => {
    setItems((prev) => {
      if (quantity === undefined) {
        const { [productId]: _, ...rest } = prev;

        return rest;
      }

      return { ...prev, [productId]: Math.max(0, Math.floor(quantity)) };
    });
  }, []);

  const setReasonValue = useCallback(
    (newReason: string) => {
      setReason(newReason);
      if (error) {
        setError(null);
      }
    },
    [error]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    items,
    reason,
    error,
    isSubmitting,
    setItemQuantity,
    setReason: setReasonValue,
    submit,
    clearError,
  };
}
