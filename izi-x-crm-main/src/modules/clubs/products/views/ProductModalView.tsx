import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input, Switch } from 'antd';
import { NumberInput } from '@/src/components';

const { TextArea } = Input;

import { Loader2, Package } from 'lucide-react';
import type { ProductFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { MediaType, PurchaseChannel } from '@graphql/generated/graphql';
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
  FieldGroup,
  FieldSet,
  FieldLegend,
  FieldError,
  MediaUpload,
} from '@/src/components';
import { ProductCategoriesSelect } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import type { ProductFormState } from '../hooks/useProductModal';
import { getEnumIcon, getEnumOptions } from '@/src/components';

type ProductFormValues = Omit<ProductFormState, 'errors'>;

export interface ProductModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  isSaving: boolean;
  values: ProductFormValues;
  errors: {
    name?: string;
    categoryId?: string;
    price?: string;
  };
  validate: () =>
    | { ok: true }
    | { ok: false; errors: { name?: string; categoryId?: string; price?: string } };
  mode: 'create' | 'edit' | 'view';
  editingProduct?: ProductFieldsFragment | null;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ProductFormState>(key: K) => (value: ProductFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
}
export function ProductModalView(props: ProductModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { clubId } = useCurrentClub();

  const dialogContentRef = useRef<HTMLDivElement>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);

  const trackMinStock = props.values.minStock !== null && props.values.minStock !== undefined;

  const togglePurchaseChannel = (channel: PurchaseChannel) => {
    const current = props.values.visibleIn;
    const next = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];

    props.handlers.setField('visibleIn')(next);
  };

  const handleTrackMinStockToggle = (checked: boolean) => {
    if (checked) {
      props.handlers.setField('minStock')(props.values.minStock ?? 5);
    } else {
      props.handlers.setField('minStock')(null);
    }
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
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Package size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('products.modal.createTitle')
                  : props.mode === 'edit'
                    ? t('products.modal.editTitle')
                    : t('products.modal.viewTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('products.modal.createDescription')
                  : props.mode === 'edit'
                    ? t('products.modal.editDescription')
                    : t('products.modal.viewDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel>{t('products.modal.fields.image')}</FieldLabel>
                <MediaUpload
                  mediaValue={imageMediaValue}
                  onMediaChange={handleImageChange}
                  uploadMediaType={MediaType.Image}
                  placeholder={t('products.modal.fields.imagePlaceholder')}
                  height={200}
                  disabled={props.readOnly}
                  onUploadingChange={setIsImageUploading}
                  recommendedSize="500x500 px"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="name">
                  {t('products.modal.fields.name')} <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="name"
                  value={props.values.name}
                  onChange={(e) => props.handlers.setField('name')(e.target.value)}
                  placeholder={t('products.modal.fields.namePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.name ? 'error' : undefined}
                />
                {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="category">
                    {t('products.modal.fields.category')}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <ProductCategoriesSelect
                    id="category"
                    clubId={clubId}
                    isDeleted={false}
                    value={props.values.categoryId || undefined}
                    onChange={(value) => props.handlers.setField('categoryId')(value || '')}
                    placeholder={t('products.modal.fields.categoryPlaceholder')}
                    style={{ width: '100%' }}
                    disabled={props.readOnly}
                    status={props.errors.categoryId ? 'error' : undefined}
                    additionalOptions={useMemo(() => {
                      if (props.editingProduct?.category && props.editingProduct.categoryId) {
                        return [
                          {
                            value: props.editingProduct.categoryId,
                            label: props.editingProduct.category.name,
                          },
                        ];
                      }

                      return [];
                    }, [props.editingProduct])}
                  />
                  {props.errors.categoryId && <FieldError>{props.errors.categoryId}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel htmlFor="price">
                    {t('products.modal.fields.price')} <span className="text-destructive">*</span>
                  </FieldLabel>
                  <NumberInput
                    id="price"
                    value={props.values.price || 0}
                    onChange={(value) => props.handlers.setField('price')(value ?? 0)}
                    min={0}
                    disabled={props.readOnly}
                    controls={false}
                    status={props.errors.price ? 'error' : undefined}
                    style={{ width: '100%' }}
                  />
                  {props.errors.price && <FieldError>{props.errors.price}</FieldError>}
                </Field>
              </div>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="trackMinStock">
                    {t('products.modal.fields.trackMinStock')}
                  </FieldLabel>
                  <Switch
                    id="trackMinStock"
                    checked={trackMinStock}
                    onChange={handleTrackMinStockToggle}
                    disabled={props.readOnly}
                  />
                </div>
                {trackMinStock && (
                  <div className="mt-3">
                    <FieldLabel htmlFor="minStock" className="pb-2">
                      {t('products.modal.fields.minStock')}
                    </FieldLabel>
                    <NumberInput
                      id="minStock"
                      value={props.values.minStock ?? 5}
                      onChange={(value) => props.handlers.setField('minStock')(value ?? null)}
                      min={0}
                      disabled={props.readOnly}
                      style={{ width: '100%' }}
                    />
                  </div>
                )}
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="description">
                  {t('products.modal.fields.description')}
                </FieldLabel>
                <TextArea
                  id="description"
                  value={props.values.description || ''}
                  onChange={(e) => props.handlers.setField('description')(e.target.value)}
                  placeholder={t('products.modal.fields.descriptionPlaceholder')}
                  className="min-h-[80px]"
                  rows={4}
                  disabled={props.readOnly}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="technicalDescription">
                  {t('products.modal.fields.technicalDescription')}
                </FieldLabel>
                <TextArea
                  id="technicalDescription"
                  value={props.values.technicalDescription || ''}
                  onChange={(e) => props.handlers.setField('technicalDescription')(e.target.value)}
                  placeholder={t('products.modal.fields.technicalDescriptionPlaceholder')}
                  className="min-h-[80px]"
                  rows={4}
                  disabled={props.readOnly}
                />
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('products.modal.fields.visibleIn')}</FieldLegend>
            <FieldGroup>
              <div className="grid grid-cols-2 gap-2">
                {getEnumOptions(intl, PurchaseChannel).map((opt) => {
                  const isSelected = props.values.visibleIn.includes(opt.value);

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
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={props.handlers.onClose}
              disabled={props.isSaving}
            >
              {t('actions.cancel')}
            </Button>

            {!props.readOnly && (
              <Button
                type="button"
                variant="brand"
                onClick={handleSave}
                disabled={props.isSaving || isImageUploading}
              >
                {props.isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('products.modal.actions.save')
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
