import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { BadgePercent } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  NumberInput,
  PlayerGroupsSelect,
  LazyLoadSelect,
} from '@/src/components';
import type { DiscountRuleFormState } from '../hooks/useDiscountRuleModal';
import { ProductCategoriesSelect } from '@/src/components';
import { useProductSelectLazyLoad } from '../hooks/useProductSelectLazyLoad';

export interface DiscountRuleModalViewProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  saving: boolean;
  values: DiscountRuleFormState;
  errors: {
    percent?: string;
    target?: string;
  };
  clubId: string;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof DiscountRuleFormState>(
      key: K
    ) => (value: DiscountRuleFormState[K]) => void;
    onSave: () => void;
  };
}
export function DiscountRuleModalView(props: DiscountRuleModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const productsLazyLoad = useProductSelectLazyLoad({
    clubId: props.clubId,
    isDeleted: false,
  });

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[720px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <BadgePercent size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('discounts.modal.createTitle')
                  : t('discounts.modal.editTitle')}
              </DialogTitle>
              <DialogDescription>{t('discounts.modal.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldLegend>{t('discounts.modal.sections.target')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="categories">{t('discounts.fields.categories')}</FieldLabel>
                <ProductCategoriesSelect
                  id="categories"
                  mode="multiple"
                  clubId={props.clubId}
                  isDeleted={false}
                  value={props.values.categoryIds}
                  placeholder={t('discounts.fields.categoriesPlaceholder')}
                  onChange={(value) => props.handlers.setField('categoryIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  status={props.errors.target ? 'error' : undefined}
                />
                {props.errors.target && <FieldError>{props.errors.target}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="products">{t('discounts.fields.products')}</FieldLabel>
                <LazyLoadSelect
                  id="products"
                  mode="multiple"
                  value={props.values.productIds}
                  placeholder={t('discounts.fields.productsPlaceholder')}
                  onChange={(value) => props.handlers.setField('productIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  status={props.errors.target ? 'error' : undefined}
                  loadPage={productsLazyLoad.loadPage}
                  loadOne={productsLazyLoad.loadOne}
                />
                <FieldDescription>{t('discounts.fields.targetUnionHint')}</FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('discounts.modal.sections.conditions')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="groups">{t('discounts.fields.playerGroups')}</FieldLabel>
                <PlayerGroupsSelect
                  id="groups"
                  mode="multiple"
                  value={props.values.playerGroupIds}
                  placeholder={t('discounts.fields.playerGroupsPlaceholder')}
                  onChange={(value) => props.handlers.setField('playerGroupIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  clubId={props.clubId}
                />
                <FieldDescription>{t('discounts.fields.playerGroupsEmptyHint')}</FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('discounts.modal.sections.discount')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="percent">
                  {t('discounts.fields.percent')} <span className="text-destructive">*</span>
                </FieldLabel>
                <NumberInput
                  id="percent"
                  value={props.values.percent}
                  onChange={(value) => props.handlers.setField('percent')(value)}
                  min={0}
                  max={100}
                  step={1}
                  status={props.errors.percent ? 'error' : undefined}
                  style={{ width: 160 }}
                />
                {props.errors.percent && <FieldError>{props.errors.percent}</FieldError>}
              </Field>
            </FieldGroup>
          </FieldSet>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={props.handlers.onClose}
              disabled={props.saving}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={props.handlers.onSave}
              loading={props.saving}
            >
              {t('discounts.modal.actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
