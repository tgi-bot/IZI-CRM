import { useCallback, useState } from 'react';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreatePromotionDocument,
  UpdatePromotionDocument,
  GetTariffsForSelectDocument,
  GetProductsForSelectDocument,
  GetCombosForSelectDocument,
  GetTariffDocument,
  GetProductDocument,
  GetComboDocument,
  TariffFieldsFragmentDoc,
  ProductFieldsFragmentDoc,
  ComboFieldsFragmentDoc,
  type CreatePromotionMutation,
  type CreatePromotionMutationVariables,
  type PromotionFieldsFragment,
  type UpdatePromotionMutation,
  type UpdatePromotionMutationVariables,
  type PurchaseChannel,
  type GetTariffQuery,
  type GetTariffQueryVariables,
  type GetProductQuery,
  type GetProductQueryVariables,
  type GetComboQuery,
  type GetComboQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  validatePromotionForm,
  type PromotionFormValidationErrors,
} from '../utils/validatePromotionForm';

type Mode = 'create' | 'edit';
export type PromotionFormState = {
  title: string;
  description: string;
  imageMediaId: string | null;
  imageUrl: string | null;
  buttonText: string;
  targetType: 'tariff' | 'product' | 'combo' | null;
  targetId: string | null;
  visibleIn: PurchaseChannel[];
  errors: PromotionFormValidationErrors;
};

const INITIAL_FORM_STATE: PromotionFormState = {
  title: '',
  description: '',
  imageMediaId: null,
  imageUrl: null,
  buttonText: '',
  targetType: null,
  targetId: null,
  visibleIn: [],
  errors: {},
};

export function usePromotionModal({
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
    channel?: PurchaseChannel[];
  };
} = {}) {
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const apolloClient = useApolloClient();
  const refetchQueries = ['GetPromotions'];
  const [promotion, setPromotion] = useState<PromotionFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<PromotionFormState>(INITIAL_FORM_STATE);
  const LIMIT = 100;

  const loadTariffsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetTariffsForSelectDocument,
        variables: {
          filters: {
            clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffs?.items ?? [];
      const totalCount = data?.tariffs?.totalCount ?? 0;
      const mapped = items.map((t) => ({ value: t.id, label: t.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadProductsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetProductsForSelectDocument,
        variables: {
          filters: {
            clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.products?.items ?? [];
      const totalCount = data?.products?.totalCount ?? 0;
      const mapped = items.map((p) => ({ value: p.id, label: p.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadCombosPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetCombosForSelectDocument,
        variables: {
          filters: {
            clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.combos?.items ?? [];
      const totalCount = data?.combos?.totalCount ?? 0;
      const mapped = items.map((c) => ({ value: c.id, label: c.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadTariffOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query<GetTariffQuery, GetTariffQueryVariables>({
        query: GetTariffDocument,
        variables: { id },
      });

      const tariff = data?.tariff ? getFragmentData(TariffFieldsFragmentDoc, data.tariff) : null;

      return tariff ? { value: tariff.id, label: tariff.name } : { value: id, label: id };
    },
    [apolloClient]
  );

  const loadProductOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query<GetProductQuery, GetProductQueryVariables>({
        query: GetProductDocument,
        variables: { id },
      });

      const product = data?.product
        ? getFragmentData(ProductFieldsFragmentDoc, data.product)
        : null;

      return product ? { value: product.id, label: product.name } : { value: id, label: id };
    },
    [apolloClient]
  );

  const loadComboOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query<GetComboQuery, GetComboQueryVariables>({
        query: GetComboDocument,
        variables: { id },
      });

      const combo = data?.combo ? getFragmentData(ComboFieldsFragmentDoc, data.combo) : null;

      return combo ? { value: combo.id, label: combo.name } : { value: id, label: id };
    },
    [apolloClient]
  );
  const [createPromotion, createState] = useMutation<
    CreatePromotionMutation,
    CreatePromotionMutationVariables
  >(CreatePromotionDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [updatePromotion, updateState] = useMutation<
    UpdatePromotionMutation,
    UpdatePromotionMutationVariables
  >(UpdatePromotionDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const mode: Mode = promotion === undefined || promotion === null ? 'create' : 'edit';
  const readOnly =
    promotion !== undefined && promotion !== null ? promotion.deletedAt !== null : false;
  const isOpen = promotion !== undefined;
  const open = (nextPromotion: PromotionFieldsFragment | null) => {
    setPromotion(nextPromotion);
    if (nextPromotion) {
      let targetType: 'tariff' | 'product' | 'combo' | null = null;
      let targetId: string | null = null;

      if (nextPromotion.targetTariffId) {
        targetType = 'tariff';
        targetId = nextPromotion.targetTariffId;
      } else if (nextPromotion.targetProductId) {
        targetType = 'product';
        targetId = nextPromotion.targetProductId;
      } else if (nextPromotion.targetComboId) {
        targetType = 'combo';
        targetId = nextPromotion.targetComboId;
      }

      setForm({
        title: nextPromotion.title,
        description: nextPromotion.description,
        imageMediaId: nextPromotion.imageMediaId,
        imageUrl: nextPromotion.image?.url || null,
        buttonText: nextPromotion.buttonText,
        targetType,
        targetId,
        visibleIn: nextPromotion.purchaseChannels,
        errors: {},
      });
    } else {
      setForm(INITIAL_FORM_STATE);
    }
  };

  const close = () => {
    setPromotion(undefined);
  };

  const setField =
    <K extends keyof PromotionFormState>(key: K) =>
    (value: PromotionFormState[K]) => {
      setForm((prev) => {
        const newForm = { ...prev, [key]: value };

        if (key === 'targetType' && value !== prev.targetType) {
          newForm.targetId = null;
          newForm.errors = {
            ...prev.errors,
            targetType: undefined,
            targetId: undefined,
          };
        } else {
          newForm.errors = key in prev.errors ? { ...prev.errors, [key]: undefined } : prev.errors;
        }

        return newForm;
      });
    };

  const save = async () => {
    if (promotion) {
      const input: {
        title: string;
        description: string;
        imageMediaId?: string | null;
        buttonText: string;
        targetTariffId: string | null;
        targetProductId: string | null;
        targetComboId: string | null;
        purchaseChannels: PurchaseChannel[];
      } = {
        title: form.title.trim(),
        description: form.description.trim(),
        buttonText: form.buttonText.trim(),
        purchaseChannels: form.visibleIn,
        targetTariffId: form.targetType === 'tariff' && form.targetId ? form.targetId : null,
        targetProductId: form.targetType === 'product' && form.targetId ? form.targetId : null,
        targetComboId: form.targetType === 'combo' && form.targetId ? form.targetId : null,
        imageMediaId: form.imageMediaId ?? null,
      };

      await updatePromotion({
        variables: {
          id: promotion.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'promotions.promotion.update.success' },
          { title: form.title.trim() }
        )
      );
    } else {
      const input: {
        title: string;
        description: string;
        imageMediaId?: string;
        buttonText: string;
        targetTariffId?: string;
        targetProductId?: string;
        targetComboId?: string;
        purchaseChannels: PurchaseChannel[];
      } = {
        title: form.title.trim(),
        description: form.description.trim(),
        buttonText: form.buttonText.trim(),
        purchaseChannels: form.visibleIn,
      };

      if (form.imageMediaId) {
        input.imageMediaId = form.imageMediaId;
      }

      if (form.targetType === 'tariff' && form.targetId) {
        input.targetTariffId = form.targetId;
      } else if (form.targetType === 'product' && form.targetId) {
        input.targetProductId = form.targetId;
      } else if (form.targetType === 'combo' && form.targetId) {
        input.targetComboId = form.targetId;
      }

      await createPromotion({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'promotions.promotion.create.success' },
          { title: form.title.trim() }
        )
      );
    }

    close();
  };

  const validate = useCallback(() => {
    const result = validatePromotionForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  return {
    values: {
      title: form.title,
      description: form.description,
      imageMediaId: form.imageMediaId,
      imageUrl: form.imageUrl,
      buttonText: form.buttonText,
      targetType: form.targetType,
      targetId: form.targetId,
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
      editingPromotion: promotion,
    },
    loadTargetPage: {
      tariffs: loadTariffsPage,
      products: loadProductsPage,
      combos: loadCombosPage,
    },
    loadTargetOne: {
      tariffs: loadTariffOne,
      products: loadProductOne,
      combos: loadComboOne,
    },
  };
}
