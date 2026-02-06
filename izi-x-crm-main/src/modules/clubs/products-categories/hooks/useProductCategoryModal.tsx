import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateProductCategoryDocument,
  UpdateProductCategoryDocument,
  type CreateProductCategoryMutation,
  type CreateProductCategoryMutationVariables,
  type ProductCategoryFieldsFragment,
  type UpdateProductCategoryMutation,
  type UpdateProductCategoryMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import {
  validateProductCategoryForm,
  type ProductCategoryFormValidationErrors,
} from '../utils/validateProductCategoryForm';

type Mode = 'create' | 'edit';
export type ProductCategoryFormState = {
  name: string;
  errors: ProductCategoryFormValidationErrors;
};

const INITIAL_FORM_STATE: ProductCategoryFormState = {
  name: '',
  errors: {},
};

export function useProductCategoryModal({
  currentPage: _currentPage,
  pageSize: _pageSize,
  search: _search,
  filters: _filters,
}: {
  currentPage?: number;
  pageSize?: number;
  search?: string;
  filters?: {
    clubId: string;
    isDeleted: boolean;
  };
} = {}) {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const refetchQueries = ['GetProductCategories'];
  const [category, setCategory] = useState<ProductCategoryFieldsFragment | null | undefined>(
    undefined
  );
  const [form, setForm] = useState<ProductCategoryFormState>(INITIAL_FORM_STATE);
  const [createCategory, createState] = useMutation<
    CreateProductCategoryMutation,
    CreateProductCategoryMutationVariables
  >(CreateProductCategoryDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [updateCategory, updateState] = useMutation<
    UpdateProductCategoryMutation,
    UpdateProductCategoryMutationVariables
  >(UpdateProductCategoryDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const mode: Mode = category === undefined || category === null ? 'create' : 'edit';
  const readOnly = false;
  const isOpen = category !== undefined;
  const open = (nextCategory: ProductCategoryFieldsFragment | null) => {
    setCategory(nextCategory);
    setForm(
      nextCategory
        ? {
            name: nextCategory.name ?? '',
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setCategory(undefined);
  };

  const setField =
    <K extends keyof ProductCategoryFormState>(key: K) =>
    (value: ProductCategoryFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const validate = useCallback(() => {
    const result = validateProductCategoryForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async (clubId: string) => {
    const input = {
      name: form.name.trim(),
    };

    if (category) {
      await updateCategory({
        variables: {
          id: category.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'productCategories.category.update.success' },
          { name: form.name.trim() }
        )
      );
    } else {
      await createCategory({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'productCategories.category.create.success' },
          { name: form.name.trim() }
        )
      );
    }

    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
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
      editingCategory: category,
    },
  };
}
