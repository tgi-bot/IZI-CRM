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
import type { TariffDiscountRuleFormState } from '../hooks/useTariffDiscountRuleModal';
import { TariffGroupsSelect } from '@/src/components';
import { useTariffSelectLazyLoad } from '../hooks/useTariffSelectLazyLoad';

export interface TariffDiscountRuleModalViewProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  saving: boolean;
  values: TariffDiscountRuleFormState;
  errors: {
    percent?: string;
    target?: string;
  };
  clubId: string;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof TariffDiscountRuleFormState>(
      key: K
    ) => (value: TariffDiscountRuleFormState[K]) => void;
    onSave: () => void;
  };
}
export function TariffDiscountRuleModalView(props: TariffDiscountRuleModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const tariffsLazyLoad = useTariffSelectLazyLoad({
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
                  ? t('tariffDiscounts.modal.createTitle')
                  : t('tariffDiscounts.modal.editTitle')}
              </DialogTitle>
              <DialogDescription>{t('tariffDiscounts.modal.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldLegend>{t('tariffDiscounts.modal.sections.target')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="tariffCategories">
                  {t('tariffDiscounts.fields.tariffCategories')}
                </FieldLabel>
                <TariffGroupsSelect
                  id="tariffCategories"
                  mode="multiple"
                  clubId={props.clubId}
                  isDeleted={false}
                  value={props.values.tariffCategoryIds}
                  placeholder={t('tariffDiscounts.fields.tariffCategoriesPlaceholder')}
                  onChange={(value) => props.handlers.setField('tariffCategoryIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  status={props.errors.target ? 'error' : undefined}
                />
                {props.errors.target && <FieldError>{props.errors.target}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="tariffs">{t('tariffDiscounts.fields.tariffs')}</FieldLabel>
                <LazyLoadSelect
                  id="tariffs"
                  mode="multiple"
                  value={props.values.tariffIds}
                  placeholder={t('tariffDiscounts.fields.tariffsPlaceholder')}
                  onChange={(value) => props.handlers.setField('tariffIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  status={props.errors.target ? 'error' : undefined}
                  loadPage={tariffsLazyLoad.loadPage}
                  loadOne={tariffsLazyLoad.loadOne}
                />
                <FieldDescription>{t('tariffDiscounts.fields.targetUnionHint')}</FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('tariffDiscounts.modal.sections.conditions')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="groups">{t('tariffDiscounts.fields.playerGroups')}</FieldLabel>
                <PlayerGroupsSelect
                  id="groups"
                  mode="multiple"
                  value={props.values.playerGroupIds}
                  placeholder={t('tariffDiscounts.fields.playerGroupsPlaceholder')}
                  onChange={(value) => props.handlers.setField('playerGroupIds')(value)}
                  style={{ width: '100%' }}
                  maxTagCount="responsive"
                  clubId={props.clubId}
                />
                <FieldDescription>
                  {t('tariffDiscounts.fields.playerGroupsEmptyHint')}
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>{t('tariffDiscounts.modal.sections.discount')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="percent">
                  {t('tariffDiscounts.fields.percent')} <span className="text-destructive">*</span>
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
              {t('tariffDiscounts.modal.actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
