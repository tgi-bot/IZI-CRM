import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateProductDocument,
  UpdateProductDocument,
  type CreateProductMutation,
  type CreateProductMutationVariables,
  type ProductFieldsFragment,
  type UpdateProductMutation,
  type UpdateProductMutationVariables,
  type PurchaseChannel,
  type AmountInput,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentClub, useCurrencyConverters } from '@/src/pages/crm/hooks';
import {
  validateProductForm,
  type ProductFormValidationErrors,
} from '../utils/validateProductForm';

type Mode = 'create' | 'edit' | 'view';
export type ProductFormState = {
  name: string;
  categoryId: string;
  price: number;
  description: string | null;
  technicalDescription: string | null;
  minStock: number | null;
  imageMediaId: string | null;
  imageUrl: string | null;
  visibleIn: PurchaseChannel[];
  errors: ProductFormValidationErrors;
};

const INITIAL_FORM_STATE: ProductFormState = {
  name: '',
  categoryId: '',
  price: 0,
  description: '',
  technicalDescription: '',
  minStock: null,
  imageMediaId: null,
  imageUrl: null,
  visibleIn: [],
  errors: {},
};

export function useProductModal({
  currentPage: _currentPage,
  pageSize: _pageSize,
  filters: _filters,
}: {
  currentPage?: number;
  pageSize?: number;
  filters?: {
    clubId: string;
    isDeleted: boolean;
    search?: string;
    categoryIds?: string[];
    channel?: PurchaseChannel[];
    showLowStockOnly?: boolean;
  };
} = {}) {
  const snackbar = useSnackbar();
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const refetchQueries = ['GetProducts'];
  const [product, setProduct] = useState<ProductFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM_STATE);
  const [createProduct, createState] = useMutation<
    CreateProductMutation,
    CreateProductMutationVariables
  >(CreateProductDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [updateProduct, updateState] = useMutation<
    UpdateProductMutation,
    UpdateProductMutationVariables
  >(UpdateProductDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const mode: Mode = product === undefined || product === null ? 'create' : 'edit';
  const readOnly = product !== undefined && product !== null ? product.deletedAt !== null : false;
  const isOpen = product !== undefined;
  const open = (nextProduct: ProductFieldsFragment | null) => {
    setProduct(nextProduct);
    setForm(
      nextProduct
        ? {
            name: nextProduct.name,
            categoryId: nextProduct.categoryId,
            price: toMajorNumber(nextProduct.price),
            description: nextProduct.description ?? null,
            technicalDescription: nextProduct.technicalDescription ?? null,
            minStock: nextProduct.minStock,
            imageMediaId: nextProduct.imageMediaId,
            imageUrl: nextProduct.image?.url || null,
            visibleIn: nextProduct.purchaseChannels,
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setProduct(undefined);
  };

  const setField =
    <K extends keyof ProductFormState>(key: K) =>
    (value: ProductFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors: key in prev.errors ? { ...prev.errors, [key]: undefined } : prev.errors,
      }));
  const save = async () => {
    const input: {
      name: string;
      categoryId: string;
      price: AmountInput;
      description?: string;
      technicalDescription?: string;
      minStock?: number;
      imageMediaId?: string | null;
      purchaseChannels: PurchaseChannel[];
    } = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      price: { major: form.price },
      description: form.description?.trim(),
      technicalDescription: form.technicalDescription?.trim(),
      minStock: form.minStock ?? undefined,
      purchaseChannels: form.visibleIn,
    };

    if (product) {
      input.imageMediaId = form.imageMediaId ?? null;
    } else {
      if (form.imageMediaId) {
        input.imageMediaId = form.imageMediaId;
      }
    }

    if (product) {
      await updateProduct({
        variables: {
          id: product.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'products.product.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createProduct({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'products.product.create.success' }, { name: form.name.trim() })
      );
    }

    close();
  };

  const validate = useCallback(() => {
    const result = validateProductForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  return {
    values: {
      name: form.name,
      categoryId: form.categoryId,
      price: form.price,
      description: form.description,
      technicalDescription: form.technicalDescription,
      minStock: form.minStock,
      imageMediaId: form.imageMediaId,
      imageUrl: form.imageUrl,
      visibleIn: form.visibleIn,
    },
    errors: form.errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      mode,
      readOnly,
      loading: createState.loading || updateState.loading,
      editingProduct: product,
    },
  };
}
