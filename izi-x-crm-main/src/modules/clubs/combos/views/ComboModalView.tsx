import { useEffect, useMemo, useRef, useState } from 'react';
import type { FC, ReactNode, RefObject } from 'react';
import * as React from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { DatePicker, NumberInput, LazyLoadSelect, Select } from '@/src/components';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';

const { TextArea } = Input;

import { Loader2, Package, Trash2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { MediaType, PurchaseChannel } from '@graphql/generated/graphql';
import {
  GetTariffsForSelectDocument,
  GetProductsForSelectDocument,
  GetTariffDocument,
  GetProductDocument,
  TariffFieldsFragmentDoc,
  ProductFieldsFragmentDoc,
  type GetTariffQuery,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useApolloClient, useLazyQuery } from '@apollo/client/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  ToggleButton,
  Field,
  FieldLabel,
  FieldDescription,
  FieldGroup,
  FieldSet,
  FieldLegend,
  FieldError,
  MediaUpload,
} from '@/src/components';
import { ComboFormState } from '../types';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';
import { getEnumIcon, getEnumOptions } from '@/src/components';

type ComboFormValues = Omit<ComboFormState, 'errors'>;
const TariffRow: FC<{
  tariff: ComboFormValues['tariffs'][0];
  index: number;
  readOnly?: boolean;
  clubId: string | undefined;
  handlers: ComboModalViewProps['handlers'];
  _dialogContentRef: RefObject<HTMLDivElement>;
  t: (id: MessageKey) => string;
  usedTariffIds: Set<string>;
  editingCombo?: ComboModalViewProps['editingCombo'];
}> = ({
  tariff,
  index,
  readOnly,
  clubId,
  handlers,
  _dialogContentRef,
  t,
  usedTariffIds,
  editingCombo,
}) => {
  const apolloClient = useApolloClient();
  const LIMIT = 100;
  const loadTariffsPage = React.useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetTariffsForSelectDocument,
        variables: {
          filters: {
            clubId: clubId || '',
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffs?.items ?? [];
      const totalCount = data?.tariffs?.totalCount ?? 0;

      const mapped = items
        .filter((t) => !usedTariffIds.has(t.id) || t.id === tariff.tariffId)
        .map((t) => ({ value: t.id, label: t.name }));

      return { items: mapped, hasMore: offset + items.length < totalCount };
    },
    [apolloClient, clubId, usedTariffIds, tariff.tariffId]
  );

  const loadTariffOne = React.useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTariffDocument,
        variables: { id },
      });

      const tariff = data?.tariff ? getFragmentData(TariffFieldsFragmentDoc, data.tariff) : null;

      return tariff ? { value: tariff.id, label: tariff.name } : { value: id, label: id };
    },
    [apolloClient]
  );
  // Load tariff to get availableZones when tariff is selected
  const [getTariff, { data: tariffData, loading: tariffLoading }] =
    useLazyQuery<GetTariffQuery>(GetTariffDocument);

  // Load tariff when tariffId changes
  useEffect(() => {
    if (tariff.tariffId) {
      void getTariff({ variables: { id: tariff.tariffId } });
    }
  }, [tariff.tariffId, getTariff]);
  // Get availableZones from the first usagePolicy of the selected tariff
  const availableZones = useMemo(() => {
    if (!tariffData?.tariff) return [];
    const tariff = getFragmentData(TariffFieldsFragmentDoc, tariffData.tariff);
    const firstUsagePolicy = tariff.usagePolicies?.[0];

    return firstUsagePolicy?.availableZones ?? [];
  }, [tariffData]);
  const selectedTariffOption = useMemo(() => {
    if (!tariff.tariffId) return [];
    const tariffFromCombo = editingCombo?.tariffs?.find((t) => t.tariffId === tariff.tariffId);

    if (!tariffFromCombo?.tariff?.name) return [];

    return [{ value: tariff.tariffId, label: tariffFromCombo.tariff.name }];
  }, [tariff.tariffId, editingCombo]);
  const availableZoneOptions = useMemo(() => {
    const options = availableZones.map((z) => ({ value: z.id, label: z.name }));

    // Add deleted zone if it's selected but not in availableZones
    if (tariff.zoneId && !options.some((opt) => opt.value === tariff.zoneId)) {
      options.push({
        value: tariff.zoneId,
        label: `${tariff.zoneId} (${t('combos.modal.fields.tariffs.zoneDeleted') || 'deleted'})`,
      });
    }

    return options;
  }, [availableZones, tariff.zoneId, t]);

  return (
    <div className="flex gap-2 items-end">
      <div className="grid gap-4 flex-1 grid-cols-3">
        <Field>
          <FieldLabel>
            {t('combos.modal.fields.tariffs.tariff')} <span className="text-destructive">*</span>
          </FieldLabel>
          <LazyLoadSelect
            value={tariff.tariffId || undefined}
            onChange={(value) =>
              void handlers.updateTariff(index, {
                tariffId: value || '',
                quantity: tariff.quantity,
              })
            }
            options={selectedTariffOption}
            loadPage={loadTariffsPage}
            loadOne={loadTariffOne}
            disabled={readOnly}
          />
        </Field>
        <Field>
          <FieldLabel>
            {t('combos.modal.fields.tariffs.zone')} <span className="text-destructive">*</span>
          </FieldLabel>
          <Select
            value={tariff.zoneId || undefined}
            onChange={(value) => {
              if (value) {
                handlers.updateTariffZone(index, value);
              }
            }}
            options={availableZoneOptions}
            disabled={readOnly || !tariff.tariffId || tariffLoading}
            loading={tariffLoading}
            placeholder={t('combos.modal.fields.tariffs.zonePlaceholder')}
            showSearch={{ optionFilterProp: 'label' }}
            style={{ width: '100%' }}
          />
        </Field>
        <Field>
          <FieldLabel>
            {t('combos.modal.fields.tariffs.quantity')} <span className="text-destructive">*</span>
          </FieldLabel>
          <NumberInput
            value={tariff.quantity}
            onChange={(value) => handlers.updateTariffQuantity(index, value ?? 1)}
            min={1}
            max={9999}
            disabled={readOnly}
            controls={false}
            style={{ width: '100%' }}
          />
        </Field>
      </div>
      {!readOnly && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => handlers.removeTariff(index)}
          className="p-3 bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 rounded-xl text-destructive transition-all"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

const ProductRow: FC<{
  product: ComboFormValues['products'][0];
  index: number;
  readOnly?: boolean;
  clubId: string | undefined;
  handlers: ComboModalViewProps['handlers'];
  _dialogContentRef: RefObject<HTMLDivElement>;
  t: (id: MessageKey) => string;
  usedProductIds: Set<string>;
  editingCombo?: ComboModalViewProps['editingCombo'];
}> = ({
  product,
  index,
  readOnly,
  clubId,
  handlers,
  _dialogContentRef,
  t,
  usedProductIds,
  editingCombo,
}) => {
  const apolloClient = useApolloClient();
  const LIMIT = 100;
  const loadProductsPage = React.useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetProductsForSelectDocument,
        variables: {
          filters: {
            clubId: clubId || '',
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.products?.items ?? [];
      const totalCount = data?.products?.totalCount ?? 0;

      const mapped = items
        .filter((p) => !usedProductIds.has(p.id) || p.id === product.productId)
        .map((p) => ({ value: p.id, label: p.name }));

      return { items: mapped, hasMore: offset + items.length < totalCount };
    },
    [apolloClient, clubId, usedProductIds, product.productId]
  );

  const loadProductOne = React.useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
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

  const selectedProductOption = useMemo(() => {
    if (!product.productId) return [];
    const productFromCombo = editingCombo?.products?.find((p) => p.productId === product.productId);

    if (!productFromCombo?.product?.name) return [];

    return [{ value: product.productId, label: productFromCombo.product.name }];
  }, [product.productId, editingCombo]);

  return (
    <div className="flex gap-2 items-end">
      <div className="grid grid-cols-2 gap-4 flex-1">
        <Field>
          <FieldLabel>
            {t('combos.modal.fields.products.product')} <span className="text-destructive">*</span>
          </FieldLabel>
          <LazyLoadSelect
            value={product.productId || undefined}
            onChange={(value) =>
              handlers.updateProduct(index, {
                productId: value || '',
                quantity: product.quantity,
              })
            }
            options={selectedProductOption}
            loadPage={loadProductsPage}
            loadOne={loadProductOne}
            disabled={readOnly}
          />
        </Field>
        <Field>
          <FieldLabel>
            {t('combos.modal.fields.products.quantity')} <span className="text-destructive">*</span>
          </FieldLabel>
          <NumberInput
            value={product.quantity}
            onChange={(value) => handlers.updateProductQuantity(index, value ?? 1)}
            min={1}
            max={9999}
            disabled={readOnly}
            controls={false}
            style={{ width: '100%' }}
          />
        </Field>
      </div>
      {!readOnly && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => handlers.removeProduct(index)}
          className="p-3 bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 rounded-xl text-destructive transition-all"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

export interface ComboModalViewProps {
  isOpen: boolean;
  readOnly?: boolean;
  isSaving: boolean;
  values: ComboFormValues;
  errors: {
    name?: string;
    items?: string;
  };
  validate: () => { ok: true } | { ok: false; errors: { name?: string; items?: string } };
  mode: 'create' | 'edit' | 'view';
  editingCombo?: ComboFieldsFragment | null;
  clubId: string | undefined;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ComboFormState>(key: K) => (value: ComboFormState[K]) => void;
    onSave: () => void | Promise<void>;
    addTariff: (tariffId: string) => Promise<void>;
    removeTariff: (index: number) => void;
    updateTariff: (
      index: number,
      tariff: {
        tariffId: string;
        quantity: number;
        usagePolicyId?: string;
        zoneId?: string;
        purchaseMultiplier?: number;
      }
    ) => void | Promise<void>;
    updateTariffZone: (index: number, zoneId: string) => void;
    updateTariffQuantity: (index: number, quantity: number) => void;
    addProduct: (productId: string) => void;
    removeProduct: (index: number) => void;
    updateProduct: (index: number, product: { productId: string; quantity: number }) => void;
    updateProductQuantity: (index: number, quantity: number) => void;
  };
}
export function ComboModalView(props: ComboModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const togglePurchaseChannel = (channel: PurchaseChannel) => {
    const current = props.values.purchaseChannels || [];
    const next = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];

    props.handlers.setField('purchaseChannels')(next);
  };

  const imageMediaValue = useMemo(() => {
    if (!props.values.imageMediaId && !props.values.imageUrl) return undefined;

    return {
      mediaId: props.values.imageMediaId || undefined,
      url: props.values.imageUrl || undefined,
    };
  }, [props.values.imageMediaId, props.values.imageUrl]);
  const handleImageChange = (value: { url?: string; mediaId?: string }) => {
    props.handlers.setField('imageMediaId')(value.mediaId || null);
    props.handlers.setField('imageUrl')(value.url || null);
  };

  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadAddTariffsPage = React.useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      if (!props.clubId) return { items: [], hasMore: false };

      const usedTariffIds = new Set(props.values.tariffs.map((t) => t.tariffId));
      const { data } = await apolloClient.query({
        query: GetTariffsForSelectDocument,
        variables: {
          filters: {
            clubId: props.clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffs?.items ?? [];
      const totalCount = data?.tariffs?.totalCount ?? 0;

      const mapped = items
        .filter((t) => !usedTariffIds.has(t.id))
        .map((t) => ({ value: t.id, label: t.name }));

      return { items: mapped, hasMore: offset + items.length < totalCount };
    },
    [apolloClient, props.clubId, props.values.tariffs]
  );

  const loadAddTariffOne = React.useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTariffDocument,
        variables: { id },
      });

      const tariff = data?.tariff ? getFragmentData(TariffFieldsFragmentDoc, data.tariff) : null;

      return tariff ? { value: tariff.id, label: tariff.name } : { value: id, label: id };
    },
    [apolloClient]
  );

  const loadAddProductsPage = React.useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      if (!props.clubId) return { items: [], hasMore: false };

      const usedProductIds = new Set(props.values.products.map((p) => p.productId));
      const { data } = await apolloClient.query({
        query: GetProductsForSelectDocument,
        variables: {
          filters: {
            clubId: props.clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.products?.items ?? [];
      const totalCount = data?.products?.totalCount ?? 0;

      const mapped = items
        .filter((p) => !usedProductIds.has(p.id))
        .map((p) => ({ value: p.id, label: p.name }));

      return { items: mapped, hasMore: offset + items.length < totalCount };
    },
    [apolloClient, props.clubId, props.values.products]
  );

  const loadAddProductOne = React.useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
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
  const handleTariffSelect = (tariffId: string | null) => {
    if (tariffId && !props.values.tariffs.some((t) => t.tariffId === tariffId)) {
      void props.handlers.addTariff(tariffId);
    }
  };

  const handleProductSelect = (productId: string | null) => {
    if (productId && !props.values.products.some((p) => p.productId === productId)) {
      props.handlers.addProduct(productId);
    }
  };

  const [selectedTariffId, setSelectedTariffId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  // Options are loaded lazily inside LazyLoadSelect.
  const handleSave = () => {
    if (props.readOnly) return;
    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[900px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Package size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('combos.modal.createTitle')
                  : props.mode === 'edit'
                    ? t('combos.modal.editTitle')
                    : t('combos.modal.viewTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('combos.modal.createDescription' as MessageKey)
                  : props.mode === 'edit'
                    ? t('combos.modal.editDescription')
                    : t('combos.modal.viewDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel>{t('combos.modal.fields.image')}</FieldLabel>
                <MediaUpload
                  mediaValue={imageMediaValue}
                  onMediaChange={handleImageChange}
                  uploadMediaType={MediaType.Image}
                  placeholder={t('combos.modal.fields.imagePlaceholder')}
                  height={200}
                  disabled={props.readOnly}
                  onUploadingChange={setIsImageUploading}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="name">
                  {t('combos.modal.fields.name')} <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="name"
                  value={props.values.name}
                  onChange={(e) => props.handlers.setField('name')(e.target.value)}
                  placeholder={t('combos.modal.fields.namePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.name ? 'error' : undefined}
                />
                {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="description">
                  {t('combos.modal.fields.description')}
                </FieldLabel>
                <TextArea
                  id="description"
                  value={props.values.description}
                  onChange={(e) => props.handlers.setField('description')(e.target.value)}
                  placeholder={t('combos.modal.fields.descriptionPlaceholder')}
                  rows={4}
                  disabled={props.readOnly}
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="price">{t('combos.modal.fields.price')}</FieldLabel>
                  <NumberInput
                    id="price"
                    value={props.values.price || 0}
                    onChange={(value) => props.handlers.setField('price')(value ?? 0)}
                    min={0}
                    disabled={props.readOnly}
                    controls={false}
                    style={{ width: '100%' }}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="maxBonusPercent">
                    {t('combos.modal.fields.maxBonusPercent')}
                  </FieldLabel>
                  <NumberInput
                    id="maxBonusPercent"
                    value={props.values.maxBonusPercent ?? 0}
                    onChange={(value) =>
                      props.handlers.setField('maxBonusPercent')(Math.floor(value ?? 0))
                    }
                    min={0}
                    max={100}
                    step={1}
                    disabled={props.readOnly}
                    controls={false}
                    style={{ width: '100%' }}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="saleStartDate">
                    {t('combos.modal.fields.saleStartDate')}
                  </FieldLabel>
                  <DatePicker
                    id="saleStartDate"
                    value={
                      props.values.saleStartDate
                        ? dayjs(props.values.saleStartDate, 'YYYY-MM-DD')
                        : null
                    }
                    onChange={(date: Dayjs | null) => {
                      props.handlers.setField('saleStartDate')(
                        date ? date.format('YYYY-MM-DD') : null
                      );
                    }}
                    placeholder={t('combos.modal.fields.saleStartDate')}
                    className="w-full"
                    disabled={props.readOnly}
                    disabledDate={(current) => {
                      if (!current) return false;
                      if (props.values.saleEndDate) {
                        return current.isAfter(
                          dayjs(props.values.saleEndDate, 'YYYY-MM-DD'),
                          'day'
                        );
                      }

                      return false;
                    }}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="saleEndDate">
                    {t('combos.modal.fields.saleEndDate')}
                  </FieldLabel>
                  <DatePicker
                    id="saleEndDate"
                    value={
                      props.values.saleEndDate
                        ? dayjs(props.values.saleEndDate, 'YYYY-MM-DD')
                        : null
                    }
                    onChange={(date: Dayjs | null) => {
                      props.handlers.setField('saleEndDate')(
                        date ? date.format('YYYY-MM-DD') : null
                      );
                    }}
                    placeholder={t('combos.modal.fields.saleEndDate')}
                    className="w-full"
                    disabled={props.readOnly}
                    disabledDate={(current) => {
                      if (!current) return false;
                      if (props.values.saleStartDate) {
                        return current.isBefore(
                          dayjs(props.values.saleStartDate, 'YYYY-MM-DD'),
                          'day'
                        );
                      }

                      return false;
                    }}
                  />
                </Field>
              </div>
            </FieldGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend>{t('combos.modal.fields.tariffs.title')}</FieldLegend>
            <FieldDescription>{t('combos.modal.fields.tariffs.description')}</FieldDescription>
            <FieldGroup>
              {props.values.tariffs.map((tariff, index) => {
                const usedTariffIds = new Set(
                  props.values.tariffs
                    .map((t, i) => (i !== index ? t.tariffId : null))
                    .filter((id): id is string => Boolean(id))
                );

                return (
                  <TariffRow
                    key={index}
                    tariff={tariff}
                    index={index}
                    readOnly={props.readOnly}
                    clubId={props.clubId}
                    handlers={props.handlers}
                    _dialogContentRef={dialogContentRef}
                    t={t}
                    usedTariffIds={usedTariffIds}
                    editingCombo={props.editingCombo}
                  />
                );
              })}
              {!props.readOnly && (
                <Field>
                  <LazyLoadSelect
                    value={selectedTariffId}
                    onChange={(value) => {
                      setSelectedTariffId(null);
                      if (value) {
                        handleTariffSelect(value);
                      }
                    }}
                    placeholder={t('combos.modal.fields.tariffs.selectPlaceholder')}
                    loadPage={loadAddTariffsPage}
                    loadOne={loadAddTariffOne}
                    style={{ width: '100%' }}
                    status={props.errors.items ? 'error' : undefined}
                  />
                </Field>
              )}
            </FieldGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend>{t('combos.modal.fields.products.title')}</FieldLegend>
            <FieldDescription>{t('combos.modal.fields.products.description')}</FieldDescription>
            <FieldGroup>
              {props.values.products.map((product, index) => {
                const usedProductIds = new Set(
                  props.values.products
                    .map((p, i) => (i !== index ? p.productId : null))
                    .filter((id): id is string => Boolean(id))
                );

                return (
                  <ProductRow
                    key={index}
                    product={product}
                    index={index}
                    readOnly={props.readOnly}
                    clubId={props.clubId}
                    handlers={props.handlers}
                    _dialogContentRef={dialogContentRef}
                    t={t}
                    usedProductIds={usedProductIds}
                    editingCombo={props.editingCombo}
                  />
                );
              })}
              {!props.readOnly && (
                <Field>
                  <LazyLoadSelect
                    value={selectedProductId}
                    onChange={(value) => {
                      setSelectedProductId(null);
                      if (value) {
                        handleProductSelect(value);
                      }
                    }}
                    placeholder={t('combos.modal.fields.products.selectPlaceholder')}
                    loadPage={loadAddProductsPage}
                    loadOne={loadAddProductOne}
                    style={{ width: '100%' }}
                    status={props.errors.items ? 'error' : undefined}
                  />
                </Field>
              )}
            </FieldGroup>
            {props.errors.items && <FieldError>{props.errors.items}</FieldError>}
          </FieldSet>
          <FieldSet>
            <FieldLegend>{t('combos.modal.fields.visibleIn.title')}</FieldLegend>
            <FieldGroup>
              <div className="grid grid-cols-2 gap-2">
                {getEnumOptions(intl, PurchaseChannel).map((opt) => {
                  const isSelected = (props.values.purchaseChannels || []).includes(opt.value);

                  return (
                    <ToggleButton
                      key={opt.value}
                      pressed={isSelected}
                      onPressedChange={() => togglePurchaseChannel(opt.value)}
                      icon={getEnumIcon(PurchaseChannel, opt.value) ?? undefined}
                      disabled={props.readOnly}
                    >
                      {opt.label}
                    </ToggleButton>
                  );
                })}
              </div>
            </FieldGroup>
          </FieldSet>
        </div>
        <DialogFooter className="p-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={props.handlers.onClose}>
            {t('actions.cancel')}
          </Button>
          {!props.readOnly && (
            <Button
              type="button"
              variant="brand"
              onClick={handleSave}
              disabled={props.isSaving || isImageUploading}
              loading={props.isSaving}
            >
              {props.isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('combos.modal.actions.save')
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
