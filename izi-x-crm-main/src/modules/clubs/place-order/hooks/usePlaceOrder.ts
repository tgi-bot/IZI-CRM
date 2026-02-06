import { useState, useCallback, useMemo, useRef } from 'react';
import { useMutation, useLazyQuery } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import { useIntl } from 'react-intl';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  CreateOrderDocument,
  GetTariffDocument,
  GetProductDocument,
  GetComboDocument,
  RegisterClubGuestPlayerDocument,
  ClubPlayerRegistrationFieldsFragmentDoc,
  type CreateOrderMutation,
  type CreateOrderMutationVariables,
  type GetTariffQuery,
  type GetTariffQueryVariables,
  type GetProductQuery,
  type GetProductQueryVariables,
  type GetComboQuery,
  type GetComboQueryVariables,
  TariffFieldsFragmentDoc,
  ProductFieldsFragmentDoc,
  ComboFieldsFragmentDoc,
  type TariffFieldsFragment,
  type ProductFieldsFragment,
  type ComboFieldsFragment,
  type RegisterClubGuestPlayerMutation,
  type RegisterClubGuestPlayerMutationVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useApolloClient } from '@apollo/client/react';
import type { CartItem, PlaceOrderFormState } from '../types';
import { CatalogItemType } from '../types';
import type { MessageKey } from '@/src/generated/messages';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const INITIAL_STATE: PlaceOrderFormState = {
  clientId: undefined,
  items: [],
  comment: undefined,
};

export function usePlaceOrder(options?: {
  clearCartOnSuccess?: boolean;
  showSuccessToast?: boolean;
  deviceZoneId?: string | null;
}) {
  const { clubId } = useCurrentClub();
  const apolloClient = useApolloClient();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const [form, setForm] = useState<PlaceOrderFormState>(INITIAL_STATE);
  const isSubmittingRef = useRef(false);
  const clearCartOnSuccess = options?.clearCartOnSuccess ?? true;
  const showSuccessToast = options?.showSuccessToast ?? true;
  const [createOrderMutation, { loading }] = useMutation<
    CreateOrderMutation,
    CreateOrderMutationVariables
  >(CreateOrderDocument, {
    refetchQueries: ['GetOrders'],
    awaitRefetchQueries: true,
  });
  const [getTariff] = useLazyQuery<GetTariffQuery, GetTariffQueryVariables>(GetTariffDocument);
  const [getProduct] = useLazyQuery<GetProductQuery, GetProductQueryVariables>(GetProductDocument);
  const [getCombo] = useLazyQuery<GetComboQuery, GetComboQueryVariables>(GetComboDocument);
  const [registerClubGuestPlayerMutation] = useMutation<
    RegisterClubGuestPlayerMutation,
    RegisterClubGuestPlayerMutationVariables
  >(RegisterClubGuestPlayerDocument, {
    awaitRefetchQueries: true,
  });
  const needsTariffConfiguration = useCallback(
    async (tariffId: string): Promise<boolean> => {
      try {
        // Try to read from cache first
        let tariff: TariffFieldsFragment | null = null;

        try {
          const cacheId = apolloClient.cache.identify({ __typename: 'Tariff', id: tariffId });

          if (cacheId) {
            tariff = apolloClient.cache.readFragment<TariffFieldsFragment>({
              id: cacheId,
              fragment: TariffFieldsFragmentDoc,
            });
          }
        } catch {
          // Cache read failed, will fallback to query
        }

        // Fallback to query if not in cache
        if (!tariff) {
          const { data } = await getTariff({ variables: { id: tariffId } });

          if (!data?.tariff) return false;
          tariff = getFragmentData(TariffFieldsFragmentDoc, data.tariff);
        }

        if (!tariff) return false;
        const hasTotalPlayTime = tariff.expirationRules?.some(
          (rule) => rule.ruleType === 'TOTAL_PLAY_TIME'
        );

        if (hasTotalPlayTime) return true;
        if (!tariff.usagePolicies || tariff.usagePolicies.length === 0) return false;
        if (tariff.usagePolicies.length > 1) return true;
        const policy = tariff.usagePolicies[0];
        const availableZones = policy.prices
          .filter((p) => Number(p.price.minor) > 0)
          .map((p) => p.zoneId);

        return availableZones.length > 1;
      } catch {
        return false;
      }
    },
    [getTariff]
  );
  const getDefaultTariffConfiguration = useCallback(
    async (tariffId: string): Promise<{ usagePolicyId: string; zoneId: string } | null> => {
      try {
        let tariff: TariffFieldsFragment | null = null;
        const cacheId = apolloClient.cache.identify({ __typename: 'Tariff', id: tariffId });

        if (cacheId) {
          tariff = apolloClient.cache.readFragment<TariffFieldsFragment>({
            id: cacheId,
            fragment: TariffFieldsFragmentDoc,
          });
        }

        if (!tariff) {
          const { data } = await getTariff({ variables: { id: tariffId } });

          if (!data?.tariff) return null;
          tariff = getFragmentData(TariffFieldsFragmentDoc, data.tariff);
        }

        if (!tariff) return null;
        const hasTotalPlayTime = tariff.expirationRules?.some(
          (rule) => rule.ruleType === 'TOTAL_PLAY_TIME'
        );

        if (hasTotalPlayTime) return null;
        if (!tariff.usagePolicies || tariff.usagePolicies.length === 0) return null;
        if (options?.deviceZoneId) {
          const policyWithDeviceZone = tariff.usagePolicies.find((policy) =>
            policy.availableZones?.some((zone) => zone.id === options.deviceZoneId)
          );

          if (policyWithDeviceZone) {
            return {
              usagePolicyId: policyWithDeviceZone.id,
              zoneId: options.deviceZoneId,
            };
          }
        }

        if (tariff.usagePolicies.length !== 1) return null;
        const policy = tariff.usagePolicies[0];
        const availableZones = policy.prices
          .filter((p) => Number(p.price.minor) > 0)
          .map((p) => p.zoneId);

        if (availableZones.length !== 1) return null;

        return {
          usagePolicyId: policy.id,
          zoneId: availableZones[0],
        };
      } catch {
        return null;
      }
    },
    [getTariff, options?.deviceZoneId]
  );
  const addItem = useCallback(
    async (itemId: string, itemType: CatalogItemType) => {
      if (itemType === CatalogItemType.Tariff) {
        const needsConfig = await needsTariffConfiguration(itemId);

        if (needsConfig) {
          return false;
        }

        const defaultConfig = await getDefaultTariffConfiguration(itemId);

        setForm((prev) => {
          const newItem: CartItem = { quantity: 1, tariffId: itemId };

          if (defaultConfig) {
            newItem.usagePolicyId = defaultConfig.usagePolicyId;
            newItem.zoneId = defaultConfig.zoneId;
          }

          return {
            ...prev,
            items: [...prev.items, newItem],
          };
        });

        return true;
      }

      // For products, check stock before adding
      if (itemType === CatalogItemType.Product) {
        // Try to get product from cache first
        let product: ProductFieldsFragment | null = null;

        try {
          const cacheId = apolloClient.cache.identify({ __typename: 'Product', id: itemId });

          if (cacheId) {
            product = apolloClient.cache.readFragment<ProductFieldsFragment>({
              id: cacheId,
              fragment: ProductFieldsFragmentDoc,
            });
          }
        } catch {
          // Cache read failed, will fallback to query
        }

        // Fallback to query if not in cache
        if (!product) {
          const { data } = await getProduct({ variables: { id: itemId } });

          if (!data?.product) {
            snackbar.error(t('placeOrder.errors.productNotFound'));

            return false;
          }

          product = getFragmentData(ProductFieldsFragmentDoc, data.product);
        }

        if (!product) {
          snackbar.error(t('placeOrder.errors.productNotFound'));

          return false;
        }

        // Check stock
        if (product.stock !== null && product.stock !== undefined) {
          // If stock is 0, don't add
          if (product.stock === 0) {
            snackbar.error(
              intl.formatMessage(
                { id: 'placeOrder.errors.insufficientStock' },
                { stock: product.stock }
              )
            );

            return false;
          }

          // Calculate current quantity in cart for this product
          const currentQuantity = form.items
            .filter((item) => item.productId === itemId)
            .reduce((sum, item) => sum + item.quantity, 0);

          // Check if adding one more would exceed stock
          if (currentQuantity >= product.stock) {
            snackbar.error(
              intl.formatMessage(
                { id: 'placeOrder.errors.insufficientStock' },
                { stock: product.stock }
              )
            );

            return false;
          }

          setForm((prev) => {
            const newItem: CartItem = { quantity: 1, productId: itemId };

            return {
              ...prev,
              items: [...prev.items, newItem],
            };
          });

          return true;
        }
      }

      // For combos, check stock before adding
      if (itemType === CatalogItemType.Combo) {
        // Try to get combo from cache first
        let combo: ComboFieldsFragment | null = null;

        try {
          const cacheId = apolloClient.cache.identify({ __typename: 'Combo', id: itemId });

          if (cacheId) {
            combo = apolloClient.cache.readFragment<ComboFieldsFragment>({
              id: cacheId,
              fragment: ComboFieldsFragmentDoc,
            });
          }
        } catch {
          // Cache read failed, will fallback to query
        }

        // Fallback to query if not in cache
        if (!combo) {
          const { data } = await getCombo({ variables: { id: itemId } });

          if (!data?.combo) {
            snackbar.error(
              intl.formatMessage({ id: 'placeOrder.errors.comboNotFound' as MessageKey })
            );

            return false;
          }

          combo = getFragmentData(ComboFieldsFragmentDoc, data.combo);
        }

        if (!combo) {
          snackbar.error(
            intl.formatMessage({ id: 'placeOrder.errors.comboNotFound' as MessageKey })
          );

          return false;
        }

        // Check stock
        if (combo.availableStock !== null && combo.availableStock !== undefined) {
          // If stock is 0, don't add
          if (combo.availableStock === 0) {
            snackbar.error(
              intl.formatMessage(
                { id: 'placeOrder.errors.insufficientStock' },
                { stock: combo.availableStock }
              )
            );

            return false;
          }

          // Calculate current quantity in cart for this combo
          const currentQuantity = form.items
            .filter((item) => item.comboId === itemId)
            .reduce((sum, item) => sum + item.quantity, 0);

          // Check if adding one more would exceed stock
          if (currentQuantity >= combo.availableStock) {
            snackbar.error(
              intl.formatMessage(
                { id: 'placeOrder.errors.insufficientStock' },
                { stock: combo.availableStock }
              )
            );

            return false;
          }

          setForm((prev) => {
            const newItem: CartItem = { quantity: 1, comboId: itemId };

            return {
              ...prev,
              items: [...prev.items, newItem],
            };
          });

          return true;
        }

        // If stock is null (unlimited), allow adding
        setForm((prev) => {
          const newItem: CartItem = { quantity: 1, comboId: itemId };

          return {
            ...prev,
            items: [...prev.items, newItem],
          };
        });

        return true;
      }

      return false;
    },
    [
      needsTariffConfiguration,
      getDefaultTariffConfiguration,
      getProduct,
      getCombo,
      form.items,
      t,
      intl,
    ]
  );
  const addItemWithConfiguration = useCallback(
    (
      itemId: string,
      itemType: CatalogItemType,
      usagePolicyId?: string,
      zoneId?: string,
      purchaseMultiplier?: number
    ) => {
      setForm((prev) => {
        const newItem: CartItem = { quantity: 1 };

        if (itemType === CatalogItemType.Product) {
          newItem.productId = itemId;
        } else if (itemType === CatalogItemType.Combo) {
          newItem.comboId = itemId;
        } else if (itemType === CatalogItemType.Tariff) {
          newItem.tariffId = itemId;
          if (usagePolicyId) newItem.usagePolicyId = usagePolicyId;
          if (zoneId) newItem.zoneId = zoneId;
          newItem.purchaseMultiplier = purchaseMultiplier ?? 1;
        }

        return {
          ...prev,
          items: [...prev.items, newItem],
        };
      });
    },
    []
  );
  const updateItemConfiguration = useCallback(
    (itemIndex: number, usagePolicyId: string, zoneId: string, purchaseMultiplier: number) => {
      setForm((prev) => ({
        ...prev,
        items: prev.items.map((item, index) => {
          if (index === itemIndex) {
            return {
              ...item,
              usagePolicyId,
              zoneId,
              purchaseMultiplier,
            };
          }

          return item;
        }),
      }));
    },
    []
  );
  const removeItem = useCallback((itemIndex: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, index) => index !== itemIndex),
    }));
  }, []);
  const updateQuantity = useCallback(
    (itemId: string, itemType: CatalogItemType, quantity: number) => {
      if (quantity <= 0) {
        setForm((prev) => ({
          ...prev,
          items: prev.items.filter((item) => {
            if (itemType === CatalogItemType.Product) return item.productId !== itemId;
            if (itemType === CatalogItemType.Combo) return item.comboId !== itemId;
            if (itemType === CatalogItemType.Tariff) return item.tariffId !== itemId;

            return true;
          }),
        }));

        return;
      }

      setForm((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (itemType === CatalogItemType.Product && item.productId === itemId) {
            return { ...item, quantity };
          }

          if (itemType === CatalogItemType.Combo && item.comboId === itemId) {
            return { ...item, quantity };
          }

          if (itemType === CatalogItemType.Tariff && item.tariffId === itemId) {
            return { ...item, quantity };
          }

          return item;
        }),
      }));
    },
    []
  );
  const setClient = useCallback((clientId: string | undefined) => {
    setForm((prev) => ({ ...prev, clientId }));
  }, []);
  const setComment = useCallback((comment: string) => {
    setForm((prev) => ({ ...prev, comment }));
  }, []);
  const updateItemComment = useCallback((itemIndex: number, comment: string) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, index) => {
        if (index === itemIndex) {
          return { ...item, comment };
        }

        return item;
      }),
    }));
  }, []);
  const clearCart = useCallback(() => {
    setForm(INITIAL_STATE);
  }, []);
  const canSubmit = useMemo(() => {
    return Boolean(form.clientId && form.items.length > 0 && clubId);
  }, [form.clientId, form.items.length, clubId]);
  const submit = useCallback(async () => {
    if (!canSubmit || !clubId || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    try {
      let playerId = form.clientId!;

      if (playerId === UNKNOWN_GUEST_VALUE) {
        const guestPlayerResult = await registerClubGuestPlayerMutation({
          variables: {
            clubId,
          },
        });

        if (!guestPlayerResult.data?.registerClubGuestPlayer) {
          snackbar.error(t('clientSelect.registerGuestPlayer.error'));

          return null;
        }

        const guestPlayer = getFragmentData(
          ClubPlayerRegistrationFieldsFragmentDoc,
          guestPlayerResult.data.registerClubGuestPlayer
        );

        if (!guestPlayer.playerId) {
          snackbar.error(t('clientSelect.registerGuestPlayer.error'));

          return null;
        }

        playerId = guestPlayer.playerId;
      }

      const result = await createOrderMutation({
        variables: {
          input: {
            clubId,
            playerId,
            products: form.items
              .filter((item) => item.productId)
              .map((item) => ({
                productId: item.productId!,
                quantity: item.quantity,
                comment: item.comment || undefined,
              })),
            tariffs: form.items
              .filter((item) => item.tariffId && item.usagePolicyId && item.zoneId)
              .map((item) => {
                const purchaseMultiplier = item.purchaseMultiplier ?? 1;

                return {
                  tariffId: item.tariffId!,
                  usagePolicyId: item.usagePolicyId!,
                  zoneId: item.zoneId!,
                  purchaseMultiplier,
                  comment: item.comment || undefined,
                };
              }),
            combos: form.items
              .filter((item) => item.comboId)
              .map((item) => ({
                comboId: item.comboId!,
                comment: item.comment || undefined,
              })),
          },
        },
      });

      if (showSuccessToast) {
        snackbar.success(t('placeOrder.success'));
      }

      if (clearCartOnSuccess) {
        clearCart();
      }

      return result.data?.createOrder.order ?? null;
    } catch {
      snackbar.error(t('placeOrder.error'));

      return null;
    } finally {
      isSubmittingRef.current = false;
    }
  }, [
    canSubmit,
    clubId,
    form,
    createOrderMutation,
    registerClubGuestPlayerMutation,
    t,
    clearCart,
    intl,
    clearCartOnSuccess,
    showSuccessToast,
  ]);

  return {
    form,
    loading,
    canSubmit,
    needsTariffConfiguration: async (tariffId: string) => {
      return await needsTariffConfiguration(tariffId);
    },
    handlers: {
      addItem,
      addItemWithConfiguration,
      removeItem,
      updateQuantity,
      setClient,
      setComment,
      updateItemComment,
      updateItemConfiguration,
      clearCart,
      submit,
    },
  };
}
