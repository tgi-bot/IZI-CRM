import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ComboFormState } from './../types';

export function useComboProducts(
  form: ComboFormState,
  setForm: Dispatch<SetStateAction<ComboFormState>>
) {
  const addProduct = useCallback(
    (productId: string) => {
      setForm((prev) => ({
        ...prev,
        products: [...prev.products, { productId, quantity: 1 }],
        errors: { ...prev.errors, items: undefined },
      }));
    },
    [setForm]
  );

  const removeProduct = useCallback(
    (index: number) => {
      setForm((prev) => ({
        ...prev,
        products: prev.products.filter((_, i) => i !== index),
      }));
    },
    [setForm]
  );

  const updateProductQuantity = useCallback(
    (index: number, quantity: number) => {
      const clampedQuantity = Math.min(Math.max(quantity, 1), 9999);

      setForm((prev) => ({
        ...prev,
        products: prev.products.map((p, i) =>
          i === index ? { ...p, quantity: clampedQuantity } : p
        ),
      }));
    },
    [setForm]
  );

  const updateProduct = useCallback(
    (index: number, product: { productId: string; quantity: number }) => {
      setForm((prev) => ({
        ...prev,
        products: prev.products.map((p, i) => (i === index ? product : p)),
      }));
    },
    [setForm]
  );

  return {
    handlers: {
      addProduct,
      removeProduct,
      updateProduct,
      updateProductQuantity,
    },
  };
}
