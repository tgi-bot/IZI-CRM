import React, { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { NumberInput } from '@/src/components';

const { TextArea } = Input;

import { Loader2, Clock } from 'lucide-react';
import type {
  ScheduleFieldsFragment,
  ZoneFieldsFragment,
  TariffFieldsFragment,
} from '@graphql/generated/graphql';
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
  FieldLabel,
  FieldGroup,
  FieldSet,
  FieldError,
} from '@/src/components';
import type { TariffFormState } from '../hooks/useTariffModal';
import { ExpirationConditionsSection } from '../components/ExpirationConditionsSection';
import { SalesPolicySection } from '../components/SalesPolicySection';
import { UsagePolicySection } from '../components/UsagePolicySection';
import { RefundPolicySection } from '../components/RefundPolicySection';
import { TariffGroupsSelect } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';

type TariffFormValues = Omit<TariffFormState, 'errors'>;

export interface TariffModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  isSaving: boolean;
  values: TariffFormValues;
  errors: {
    name?: string;
    salesPolicies?: string;
    usagePolicies?: string;
    expirationRules?: string;
  };
  validate: () =>
    | { ok: true }
    | {
        ok: false;
        errors: {
          name?: string;
          salesPolicies?: string;
          usagePolicies?: string;
          expirationRules?: string;
        };
      };
  mode: 'create' | 'edit' | 'view';
  schedules: ScheduleFieldsFragment[];
  zones: ZoneFieldsFragment[];
  editingTariff?: TariffFieldsFragment | null;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof TariffFormState>(key: K) => (value: TariffFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
}
export function TariffModalView(props: TariffModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { clubId } = useCurrentClub();

  const dialogContentRef = useRef<HTMLDivElement>(null);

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
              <Clock size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('tariffs.modal.createTitle')
                  : props.mode === 'edit'
                    ? t('tariffs.modal.editTitle')
                    : t('tariffs.modal.viewTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('tariffs.modal.createDescription')
                  : props.mode === 'edit'
                    ? t('tariffs.modal.editDescription')
                    : t('tariffs.modal.viewDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">
                  {t('tariffs.modal.fields.name')} <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="name"
                  value={props.values.name}
                  onChange={(e) => props.handlers.setField('name')(e.target.value)}
                  placeholder={t('tariffs.modal.fields.namePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.name ? 'error' : undefined}
                />
                {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="tariffGroup">
                    {t('tariffs.modal.fields.tariffGroup')}
                  </FieldLabel>
                  <TariffGroupsSelect
                    id="tariffGroup"
                    clubId={clubId}
                    isDeleted={false}
                    value={props.values.tariffGroupId || undefined}
                    onChange={(value) => props.handlers.setField('tariffGroupId')(value || null)}
                    placeholder={t('tariffs.modal.fields.tariffGroupPlaceholder')}
                    style={{ width: '100%' }}
                    disabled={props.readOnly}
                    allowClear
                    additionalOptions={useMemo(() => {
                      if (props.editingTariff?.tariffGroup && props.editingTariff.tariffGroupId) {
                        return [
                          {
                            value: props.editingTariff.tariffGroupId,
                            label: props.editingTariff.tariffGroup.name,
                          },
                        ];
                      }

                      return [];
                    }, [props.editingTariff])}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="maxBonusPercent">
                    {t('tariffs.modal.fields.maxBonusPercent')}
                  </FieldLabel>
                  <NumberInput
                    id="maxBonusPercent"
                    value={props.values.maxBonusPercent || 0}
                    onChange={(value) => props.handlers.setField('maxBonusPercent')(value ?? 0)}
                    min={0}
                    max={100}
                    disabled={props.readOnly}
                    controls={false}
                    style={{ width: '100%' }}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="description">
                  {t('tariffs.modal.fields.description')}
                </FieldLabel>
                <TextArea
                  id="description"
                  value={props.values.description || ''}
                  onChange={(e) => props.handlers.setField('description')(e.target.value)}
                  placeholder={t('tariffs.modal.fields.descriptionPlaceholder')}
                  className="min-h-[80px]"
                  rows={4}
                  disabled={props.readOnly}
                />
              </Field>
            </FieldGroup>
          </FieldSet>

          <ExpirationConditionsSection
            expirationRules={props.values.expirationRules}
            onChange={(rules) => props.handlers.setField('expirationRules')(rules)}
            readOnly={props.readOnly}
          />
          {props.errors.expirationRules && <FieldError>{props.errors.expirationRules}</FieldError>}

          <SalesPolicySection
            salesPolicies={props.values.salesPolicies}
            onChange={(policies) => props.handlers.setField('salesPolicies')(policies)}
            schedules={props.schedules}
            readOnly={props.readOnly}
          />
          {props.errors.salesPolicies && <FieldError>{props.errors.salesPolicies}</FieldError>}

          <UsagePolicySection
            usagePolicies={props.values.usagePolicies}
            onChange={(policies) => props.handlers.setField('usagePolicies')(policies)}
            schedules={props.schedules}
            zones={props.zones}
            readOnly={props.readOnly}
          />
          {props.errors.usagePolicies && <FieldError>{props.errors.usagePolicies}</FieldError>}

          <RefundPolicySection
            earlyEndTimeBehavior={props.values.earlyEndTimeBehavior}
            refundMode={props.values.refundMode}
            onChange={(next) => {
              props.handlers.setField('earlyEndTimeBehavior')(next.earlyEndTimeBehavior);
              props.handlers.setField('refundMode')(next.refundMode);
            }}
            readOnly={props.readOnly}
          />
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
              <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
                {props.isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('tariffs.modal.actions.save')
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
