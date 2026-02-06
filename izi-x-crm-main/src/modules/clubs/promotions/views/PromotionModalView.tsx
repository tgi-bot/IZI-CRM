import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';

const { TextArea } = Input;

import { Loader2, Megaphone } from 'lucide-react';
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
  FieldDescription,
  FieldGroup,
  FieldSet,
  FieldLegend,
  FieldError,
  MediaUpload,
  LazyLoadSelect,
  Select,
} from '@/src/components';
import type { PromotionFormState } from '../hooks/usePromotionModal';
import type { PromotionFieldsFragment } from '@graphql/generated/graphql';
import { getEnumIcon, getEnumOptions } from '@/src/components';

type PromotionFormValues = Omit<PromotionFormState, 'errors'>;

export interface PromotionModalViewProps {
  isOpen: boolean;
  readOnly?: boolean;
  isSaving: boolean;
  values: PromotionFormValues;
  errors: {
    title?: string;
    description?: string;
    buttonText?: string;
    targetType?: string;
    targetId?: string;
  };
  validate: () =>
    | { ok: true }
    | {
        ok: false;
        errors: {
          title?: string;
          description?: string;
          buttonText?: string;
          targetType?: string;
          targetId?: string;
        };
      };
  mode: 'create' | 'edit' | 'view';
  editingPromotion?: PromotionFieldsFragment | null;
  loadTargetPage: {
    tariffs: (args: { offset: number; search?: string }) => Promise<{
      items: Array<{ value: string; label: string }>;
      hasMore: boolean;
    }>;
    products: (args: { offset: number; search?: string }) => Promise<{
      items: Array<{ value: string; label: string }>;
      hasMore: boolean;
    }>;
    combos: (args: { offset: number; search?: string }) => Promise<{
      items: Array<{ value: string; label: string }>;
      hasMore: boolean;
    }>;
  };
  loadTargetOne: {
    tariffs: (id: string) => Promise<{ value: string; label: string }>;
    products: (id: string) => Promise<{ value: string; label: string }>;
    combos: (id: string) => Promise<{ value: string; label: string }>;
  };
  handlers: {
    onClose: () => void;
    setField: <K extends keyof PromotionFormState>(
      key: K
    ) => (value: PromotionFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
}
export function PromotionModalView(props: PromotionModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const dialogContentRef = useRef<HTMLDivElement>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);

  const togglePurchaseChannel = (channel: PurchaseChannel) => {
    const current = props.values.visibleIn;
    const next = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];

    props.handlers.setField('visibleIn')(next);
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

  const targetTypeOptions = [
    { value: 'tariff', label: t('promotions.modal.fields.targetType.tariff') },
    { value: 'product', label: t('promotions.modal.fields.targetType.product') },
    { value: 'combo', label: t('promotions.modal.fields.targetType.combo') },
  ];

  const targetStaticOptions = useMemo(() => {
    if (!props.values.targetType || !props.values.targetId) return [];

    if (props.values.targetType === 'tariff' && props.editingPromotion?.targetTariff) {
      return [{ value: props.values.targetId, label: props.editingPromotion.targetTariff.name }];
    }

    if (props.values.targetType === 'product' && props.editingPromotion?.targetProduct) {
      return [{ value: props.values.targetId, label: props.editingPromotion.targetProduct.name }];
    }

    if (props.values.targetType === 'combo' && props.editingPromotion?.targetCombo) {
      return [{ value: props.values.targetId, label: props.editingPromotion.targetCombo.name }];
    }

    return [];
  }, [props.values.targetType, props.values.targetId, props.editingPromotion]);

  const loadTargetPage = useMemo(() => {
    if (props.values.targetType === 'tariff') return props.loadTargetPage.tariffs;
    if (props.values.targetType === 'product') return props.loadTargetPage.products;
    if (props.values.targetType === 'combo') return props.loadTargetPage.combos;

    return undefined;
  }, [props.values.targetType, props.loadTargetPage]);

  const loadTargetOne = useMemo(() => {
    if (props.values.targetType === 'tariff') return props.loadTargetOne.tariffs;
    if (props.values.targetType === 'product') return props.loadTargetOne.products;
    if (props.values.targetType === 'combo') return props.loadTargetOne.combos;

    return undefined;
  }, [props.values.targetType, props.loadTargetOne]);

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
              <Megaphone size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('promotions.modal.createTitle')
                  : props.mode === 'edit'
                    ? t('promotions.modal.editTitle')
                    : t('promotions.modal.viewTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('promotions.modal.createDescription' as MessageKey)
                  : props.mode === 'edit'
                    ? t('promotions.modal.editDescription')
                    : t('promotions.modal.viewDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel>{t('promotions.modal.fields.image')}</FieldLabel>
                <MediaUpload
                  mediaValue={imageMediaValue}
                  onMediaChange={handleImageChange}
                  uploadMediaType={MediaType.Image}
                  placeholder={t('promotions.modal.fields.imagePlaceholder')}
                  height={200}
                  disabled={props.readOnly}
                  onUploadingChange={setIsImageUploading}
                  recommendedSize="350x210 px"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="title">
                  {t('promotions.modal.fields.title')} <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="title"
                  value={props.values.title}
                  onChange={(e) => props.handlers.setField('title')(e.target.value)}
                  placeholder={t('promotions.modal.fields.titlePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.title ? 'error' : undefined}
                />
                {props.errors.title && <FieldError>{props.errors.title}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="description">
                  {t('promotions.modal.fields.description')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <TextArea
                  id="description"
                  value={props.values.description}
                  onChange={(e) => props.handlers.setField('description')(e.target.value)}
                  placeholder={t('promotions.modal.fields.descriptionPlaceholder')}
                  rows={4}
                  disabled={props.readOnly}
                  status={props.errors.description ? 'error' : undefined}
                />
                {props.errors.description && <FieldError>{props.errors.description}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="buttonText">
                  {t('promotions.modal.fields.buttonText')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="buttonText"
                  value={props.values.buttonText}
                  onChange={(e) => props.handlers.setField('buttonText')(e.target.value)}
                  placeholder={t('promotions.modal.fields.buttonTextPlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.buttonText ? 'error' : undefined}
                />
                {props.errors.buttonText && <FieldError>{props.errors.buttonText}</FieldError>}
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('promotions.modal.fields.target.title')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="targetType">
                  {t('promotions.modal.fields.targetTypeLabel')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <Select
                  id="targetType"
                  value={props.values.targetType || undefined}
                  onChange={(value) => props.handlers.setField('targetType')(value)}
                  placeholder={t('promotions.modal.fields.targetTypePlaceholder')}
                  options={targetTypeOptions}
                  style={{ width: '100%' }}
                  disabled={props.readOnly}
                  status={props.errors.targetType ? 'error' : undefined}
                />
                {props.errors.targetType && <FieldError>{props.errors.targetType}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="targetId">
                  {t('promotions.modal.fields.targetId')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                {loadTargetPage && loadTargetOne ? (
                  <LazyLoadSelect
                    id="targetId"
                    value={props.values.targetId || undefined}
                    onChange={(value) => props.handlers.setField('targetId')(value)}
                    placeholder={t('promotions.modal.fields.targetIdPlaceholder')}
                    options={targetStaticOptions}
                    loadPage={loadTargetPage}
                    loadOne={loadTargetOne}
                    style={{ width: '100%' }}
                    disabled={!props.values.targetType || props.readOnly}
                    status={props.errors.targetId ? 'error' : undefined}
                  />
                ) : (
                  <LazyLoadSelect
                    id="targetId"
                    value={props.values.targetId || undefined}
                    onChange={(value) => props.handlers.setField('targetId')(value)}
                    placeholder={t('promotions.modal.fields.targetIdPlaceholder')}
                    options={targetStaticOptions}
                    style={{ width: '100%' }}
                    disabled={!props.values.targetType || props.readOnly}
                    status={props.errors.targetId ? 'error' : undefined}
                  />
                )}
                {!props.values.targetType && !props.errors.targetId && (
                  <FieldDescription>
                    {t('promotions.modal.fields.targetIdDescription')}
                  </FieldDescription>
                )}
                {props.errors.targetId && <FieldError>{props.errors.targetId}</FieldError>}
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('promotions.modal.fields.visibleIn.title')}</FieldLegend>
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
                  t('promotions.modal.actions.save')
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
