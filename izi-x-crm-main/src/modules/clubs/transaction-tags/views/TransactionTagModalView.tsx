import React, { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { Loader2, Tag } from 'lucide-react';
import {
  AccountType,
  ChargeSubject,
  TransactionDirection,
  TransactionType,
} from '@graphql/generated/graphql';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldDescription,
  Select,
  getEnumOptions,
  getTransactionFieldsForTypeInTag,
} from '@/src/components';
import type { TransactionTagFormState } from '../hooks/useTransactionTagModal';
import type { TransactionTagFormValidationErrors } from '../utils/validateTransactionTagForm';
import { MessageKey } from '@/src/generated/messages';

export interface TransactionTagModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  isSaving: boolean;
  values: Omit<TransactionTagFormState, 'errors'>;
  errors: TransactionTagFormValidationErrors;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof TransactionTagFormState>(
      key: K
    ) => (value: TransactionTagFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: TransactionTagFormValidationErrors };
  mode: 'create' | 'edit' | 'view';
}
export function TransactionTagModalView(props: TransactionTagModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const transactionTypeOptions = useMemo(
    () => getEnumOptions(intl, TransactionType).map((o) => ({ value: o.value, label: o.label })),
    [intl]
  );
  const transactionSubjectOptions = useMemo(
    () => getEnumOptions(intl, ChargeSubject).map((o) => ({ value: o.value, label: o.label })),
    [intl]
  );
  const accountTypeOptions = useMemo(
    () => getEnumOptions(intl, AccountType).map((o) => ({ value: o.value, label: o.label })),
    [intl]
  );
  const directionOptions = useMemo(
    () =>
      getEnumOptions(intl, TransactionDirection).map((o) => ({ value: o.value, label: o.label })),
    [intl]
  );

  const visibleFields = useMemo(
    () => getTransactionFieldsForTypeInTag(props.values.applicableTypes),
    [props.values.applicableTypes]
  );

  const showSubjectField = visibleFields.includes('subject');
  const showAccountTypeField = visibleFields.includes('accountType');
  const showDirectionField = visibleFields.includes('direction');

  const handleSave = () => {
    if (props.readOnly) return;

    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  const title =
    props.mode === 'create'
      ? t('transactionTags.modal.createTitle')
      : props.mode === 'edit'
        ? t('transactionTags.modal.editTitle')
        : t('transactionTags.modal.viewTitle');

  const description =
    props.mode === 'create'
      ? t('transactionTags.modal.createDescription')
      : props.mode === 'edit'
        ? t('transactionTags.modal.editDescription')
        : t('transactionTags.modal.viewDescription');

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0">
              <Tag size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="title">
                  {t('transactionTags.modal.fields.title')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="title"
                  value={props.values.title}
                  onChange={(e) => props.handlers.setField('title')(e.target.value)}
                  placeholder={t('transactionTags.modal.fields.titlePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.title ? 'error' : undefined}
                />
                {props.errors.title && <FieldError>{props.errors.title}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="applicableTypes">
                  {t('transactionTags.modal.fields.applicableTypes')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <FieldDescription>
                  {t('transactionTags.modal.fields.applicableTypesDescription')}
                </FieldDescription>
                <Select
                  id="applicableTypes"
                  value={props.values.applicableTypes}
                  onChange={(value) => props.handlers.setField('applicableTypes')(value)}
                  options={transactionTypeOptions}
                  placeholder={t('transactionTags.modal.fields.applicableTypes')}
                  className="w-full"
                  disabled={props.readOnly}
                  allowClear
                  showSearch={false}
                  status={props.errors.applicableTypes ? 'error' : undefined}
                />
                {props.errors.applicableTypes && (
                  <FieldError>{props.errors.applicableTypes}</FieldError>
                )}
              </Field>

              {showAccountTypeField && (
                <Field>
                  <FieldLabel htmlFor="applicableAccountTypes">
                    {t('transactionTags.modal.fields.applicableAccountTypes')}
                  </FieldLabel>
                  <FieldDescription>
                    {t('transactionTags.modal.fields.applicableAccountTypesDescription')}
                  </FieldDescription>
                  <Select
                    id="applicableAccountTypes"
                    mode="multiple"
                    value={props.values.applicableAccountTypes}
                    onChange={(value) => props.handlers.setField('applicableAccountTypes')(value)}
                    options={accountTypeOptions}
                    placeholder={t(
                      'transactionTags.modal.fields.applicableAccountTypesPlaceholder'
                    )}
                    className="w-full"
                    disabled={props.readOnly}
                    allowClear
                    showSearch={false}
                  />
                </Field>
              )}

              {showSubjectField && (
                <Field>
                  <FieldLabel htmlFor="applicableSubjects">
                    {t('transactionTags.modal.fields.applicableSubjects')}
                  </FieldLabel>
                  <FieldDescription>
                    {t('transactionTags.modal.fields.applicableSubjectsDescription')}
                  </FieldDescription>
                  <Select
                    id="applicableSubjects"
                    mode="multiple"
                    value={props.values.applicableSubjects}
                    onChange={(value) => props.handlers.setField('applicableSubjects')(value)}
                    options={transactionSubjectOptions}
                    placeholder={t('transactionTags.modal.fields.applicableSubjectsPlaceholder')}
                    className="w-full"
                    disabled={props.readOnly}
                    allowClear
                    showSearch={false}
                  />
                </Field>
              )}

              {showDirectionField && (
                <Field>
                  <FieldLabel htmlFor="applicableDirections">
                    {t('transactionTags.modal.fields.applicableDirections')}
                  </FieldLabel>
                  <FieldDescription>
                    {t('transactionTags.modal.fields.applicableDirectionsDescription')}
                  </FieldDescription>
                  <Select
                    id="applicableDirections"
                    mode="multiple"
                    value={props.values.applicableDirections}
                    onChange={(value) => props.handlers.setField('applicableDirections')(value)}
                    options={directionOptions}
                    placeholder={t(
                      'transactionTags.modal.fields.applicableDirectionsPlaceholder' as MessageKey
                    )}
                    className="w-full"
                    disabled={props.readOnly}
                    allowClear
                    showSearch={false}
                  />
                </Field>
              )}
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
              disabled={props.isSaving}
              loading={props.isSaving}
            >
              {props.isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('transactionTags.modal.actions.save')
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
