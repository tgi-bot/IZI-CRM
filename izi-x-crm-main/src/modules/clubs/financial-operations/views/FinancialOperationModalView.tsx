import React, { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { Wallet, Loader2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { RequireAccess } from '@/src/core';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  LazyLoadSelect,
  ClientSelect,
  NumberInput,
  getCurrencySymbol,
} from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { PaymentMethodKind } from '@/src/core';
import type { FinancialOperationFormState } from '../utils/validateFinancialOperationForm';
import type { FinancialOperationTypeOption } from '../types';

const OPERATION_TYPES: FinancialOperationTypeOption[] = [
  {
    value: 'topUp',
    label: 'financialOperations.modal.operations.topUp.label',
    description: 'financialOperations.modal.operations.topUp.description',
  },
  {
    value: 'adjustRealBalance',
    label: 'financialOperations.modal.operations.adjustRealBalance.label',
    description: 'financialOperations.modal.operations.adjustRealBalance.description',
  },
  {
    value: 'creditBonus',
    label: 'financialOperations.modal.operations.creditBonus.label',
    description: 'financialOperations.modal.operations.creditBonus.description',
  },
  {
    value: 'debitBonus',
    label: 'financialOperations.modal.operations.debitBonus.label',
    description: 'financialOperations.modal.operations.debitBonus.description',
  },
  {
    value: 'refundTransaction',
    label: 'financialOperations.modal.operations.refundTransaction.label',
    description: 'financialOperations.modal.operations.refundTransaction.description',
  },
];

export interface FinancialOperationModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  isCashboxProcessing?: boolean;
  values: Omit<FinancialOperationFormState, 'errors'>;
  errors: FinancialOperationFormState['errors'];
  clubPlayer: {
    gamingBalance: number;
    bonusBalance: number;
    player: {
      name: string | null;
      surname: string | null;
      phone: string | null;
      email: string | null;
    };
  } | null;
  handlers: {
    setField: <K extends keyof FinancialOperationFormState>(
      key: K
    ) => (value: FinancialOperationFormState[K]) => void;
    setPlayerBalancesMinorOverride: (
      balances: {
        playerId: string;
        gamingBalanceMinor: number;
        bonusBalanceMinor: number;
      } | null
    ) => void;
    setRefundTransaction: (
      data: { transactionId: string; maxRefundAmount?: number } | null
    ) => void;
    close: () => void;
    save: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: FinancialOperationFormState['errors'] };
  loadTagsPage: (args: { offset: number; search?: string }) => Promise<{
    items: Array<{ value: string; label: string }>;
    hasMore: boolean;
  }>;
  loadTagOne: (id: string) => Promise<{ value: string; label: string }>;
  loadRefundTransactionsPage: (args: { offset: number; search?: string }) => Promise<{
    items: Array<{ value: string; label: string; maxRefundAmount?: number }>;
    hasMore: boolean;
  }>;
  loadRefundTransactionOne: (id: string) => Promise<{
    value: string;
    label: string;
    maxRefundAmount?: number;
  }>;
  maxRefundAmount?: number;
  maxAmount?: number;
}
export function FinancialOperationModalView(props: FinancialOperationModalViewProps): ReactNode {
  const intl = useIntl();
  const { club } = useCurrentClub();
  const t = (id: MessageKey, values?: Record<string, string | number | boolean>) =>
    intl.formatMessage({ id }, values);

  const dialogContentRef = useRef<HTMLDivElement>(null);
  const isConnectingToCashbox = props.isCashboxProcessing ?? false;

  const selectedOperationType = useMemo(() => {
    const op = OPERATION_TYPES.find((op) => op.value === props.values.operationType);

    return op
      ? {
          value: op.value,
          label: t(op.label as MessageKey),
          description: t(op.description as MessageKey),
        }
      : null;
  }, [props.values.operationType, t]);

  const operationType = props.values.operationType;
  const isDebitOperation =
    operationType === 'debitBonus' ||
    (operationType === 'adjustRealBalance' && props.values.realBalanceAction === 'debit');
  const isTopUp = operationType === 'topUp';
  const isAdjustRealBalance = operationType === 'adjustRealBalance';
  const isRefundTransaction = operationType === 'refundTransaction';
  const isCreditBonus = operationType === 'creditBonus';
  const shouldShowPaymentMethod = isTopUp;
  const isReasonRequired =
    isAdjustRealBalance || operationType === 'debitBonus' || isRefundTransaction;

  const handleSave = () => {
    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.save();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.close}>
      <DialogContent
        className="sm:max-w-[600px] p-0 max-h-[90vh] overflow-hidden flex flex-col"
        ref={dialogContentRef}
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Wallet size={24} />
            </div>
            <div>
              <DialogTitle>
                {selectedOperationType?.label ?? t('financialOperations.title')}
              </DialogTitle>
              <DialogDescription>
                {selectedOperationType?.description ?? t('financialOperations.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel>
                  {t('financialOperations.modal.fields.player')}{' '}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <FieldContent>
                  <ClientSelect
                    value={props.values.playerId || undefined}
                    onChange={(val) => {
                      const playerId = (val as string) || '';

                      props.handlers.setField('playerId')(playerId);
                    }}
                    onFreshClientData={(data) => {
                      props.handlers.setPlayerBalancesMinorOverride(data);
                    }}
                    placeholder={t('financialOperations.modal.fields.playerPlaceholder')}
                    hideCreateClient={true}
                    hideUnknownGuest={true}
                    customLabelRender={true}
                    allowClear={true}
                    status={props.errors.playerId ? 'error' : undefined}
                    style={{ width: '100%' }}
                  />
                  {props.errors.playerId && <FieldError>{props.errors.playerId}</FieldError>}
                </FieldContent>
              </Field>

              {isRefundTransaction && (
                <Field>
                  <FieldLabel>
                    {t('financialOperations.modal.fields.transaction')}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <LazyLoadSelect
                      value={props.values.originalTransactionId || undefined}
                      onChange={(value, option) => {
                        const transactionId = (value as string) || '';

                        const getMax = (opt: unknown): number | undefined => {
                          if (typeof opt !== 'object' || opt === null) return undefined;
                          if ('maxRefundAmount' in opt) {
                            const v = (opt as { maxRefundAmount?: unknown }).maxRefundAmount;

                            return typeof v === 'number' ? v : undefined;
                          }

                          if ('data' in opt && (opt as { data?: unknown }).data) {
                            const data = (opt as { data?: unknown }).data;

                            if (
                              typeof data === 'object' &&
                              data !== null &&
                              'maxRefundAmount' in data
                            ) {
                              const v = (data as { maxRefundAmount?: unknown }).maxRefundAmount;

                              return typeof v === 'number' ? v : undefined;
                            }
                          }

                          return undefined;
                        };

                        props.handlers.setRefundTransaction({
                          transactionId,
                          maxRefundAmount: getMax(option),
                        });
                      }}
                      placeholder={t('financialOperations.modal.fields.transactionPlaceholder')}
                      loadPage={props.loadRefundTransactionsPage}
                      loadOne={props.loadRefundTransactionOne}
                      status={props.errors.originalTransactionId ? 'error' : undefined}
                      style={{ width: '100%' }}
                      disabled={!props.values.playerId}
                    />
                    {props.errors.originalTransactionId && (
                      <FieldError>{props.errors.originalTransactionId}</FieldError>
                    )}
                  </FieldContent>
                </Field>
              )}

              {isAdjustRealBalance && (
                <RequireAccess
                  access={[
                    'club.finance.op.creditGamingBalance',
                    'club.finance.op.debitGamingBalance',
                  ]}
                  mode="any"
                >
                  <Field>
                    <FieldLabel>{t('financialOperations.modal.fields.adjustAction')}</FieldLabel>
                    <FieldContent>
                      <div className="flex gap-2">
                        <RequireAccess access="club.finance.op.creditGamingBalance">
                          <Button
                            type="button"
                            variant={
                              props.values.realBalanceAction === 'credit' ? 'brand' : 'outline'
                            }
                            onClick={() => props.handlers.setField('realBalanceAction')('credit')}
                            className="flex-1"
                          >
                            {t('financialOperations.modal.adjust.actions.credit')}
                          </Button>
                        </RequireAccess>
                        <RequireAccess access="club.finance.op.debitGamingBalance">
                          <Button
                            type="button"
                            variant={
                              props.values.realBalanceAction === 'debit' ? 'brand' : 'outline'
                            }
                            onClick={() => props.handlers.setField('realBalanceAction')('debit')}
                            className="flex-1"
                          >
                            {t('financialOperations.modal.adjust.actions.debit')}
                          </Button>
                        </RequireAccess>
                      </div>
                    </FieldContent>
                  </Field>
                </RequireAccess>
              )}

              {!isRefundTransaction && (
                <Field>
                  <FieldLabel>
                    {isDebitOperation
                      ? t('financialOperations.modal.fields.debitAmount')
                      : t('financialOperations.modal.fields.amount')}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <div className="relative w-full">
                      <NumberInput
                        value={props.values.amount ? parseFloat(props.values.amount) : undefined}
                        onChange={(value) => {
                          const numValue = value ?? 0;
                          const maxAmount = props.maxAmount ?? Infinity;
                          const clampedValue = Math.min(numValue, maxAmount);
                          const amountStr = clampedValue.toString();

                          props.handlers.setField('amount')(amountStr);
                          if (props.values.paymentMethod === PaymentMethodKind.Cash) {
                            const currentCashAmount = props.values.cashAmount || '';
                            const oldAmount = props.values.amount || '';

                            if (!currentCashAmount || currentCashAmount === oldAmount) {
                              props.handlers.setField('cashAmount')(amountStr);
                            }
                          }
                        }}
                        placeholder={
                          isDebitOperation
                            ? t('financialOperations.modal.fields.debitAmountPlaceholder')
                            : t('financialOperations.modal.fields.amountPlaceholder')
                        }
                        min={0}
                        max={props.maxAmount}
                        step={0.01}
                        controls={false}
                        status={props.errors.amount ? 'error' : undefined}
                        style={{ width: '100%', paddingRight: '40px' }}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                        {getCurrencySymbol(club.currency)}
                      </span>
                    </div>
                    {props.errors.amount && <FieldError>{props.errors.amount}</FieldError>}
                  </FieldContent>
                </Field>
              )}

              {isRefundTransaction && (
                <Field>
                  <FieldLabel>
                    {t('financialOperations.modal.fields.refundAmount')}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <div className="relative w-full">
                      <NumberInput
                        value={props.values.amount ? parseFloat(props.values.amount) : undefined}
                        onChange={(value) => {
                          const numValue = value ?? 0;
                          const maxAmount = props.maxRefundAmount ?? Infinity;
                          const clampedValue = Math.min(numValue, maxAmount);

                          props.handlers.setField('amount')(clampedValue.toString());
                        }}
                        placeholder={t('financialOperations.modal.fields.refundAmountPlaceholder')}
                        min={0}
                        max={props.maxRefundAmount}
                        step={0.01}
                        controls={false}
                        status={props.errors.amount ? 'error' : undefined}
                        style={{ width: '100%' }}
                      />
                    </div>
                    {props.errors.amount && <FieldError>{props.errors.amount}</FieldError>}
                  </FieldContent>
                </Field>
              )}

              {shouldShowPaymentMethod && (
                <Field>
                  <FieldLabel>{t('financialOperations.modal.fields.paymentMethod')}</FieldLabel>
                  <FieldContent>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={
                          props.values.paymentMethod === PaymentMethodKind.Card
                            ? 'brand'
                            : 'outline'
                        }
                        onClick={() => {
                          props.handlers.setField('paymentMethod')(PaymentMethodKind.Card);
                          props.handlers.setField('cashAmount')('');
                        }}
                        className="flex-1"
                      >
                        {t('financialOperations.modal.fields.paymentMethodCard')}
                      </Button>
                      <Button
                        type="button"
                        variant={
                          props.values.paymentMethod === PaymentMethodKind.Cash
                            ? 'brand'
                            : 'outline'
                        }
                        onClick={() => {
                          props.handlers.setField('paymentMethod')(PaymentMethodKind.Cash);
                          if (props.values.amount) {
                            props.handlers.setField('cashAmount')(props.values.amount);
                          }
                        }}
                        className="flex-1"
                      >
                        {t('financialOperations.modal.fields.paymentMethodCash')}
                      </Button>
                    </div>
                  </FieldContent>
                </Field>
              )}

              {shouldShowPaymentMethod && props.values.paymentMethod === PaymentMethodKind.Cash && (
                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>{t('financialOperations.modal.fields.cashAmount')}</FieldLabel>
                    <FieldContent>
                      <div className="relative w-full">
                        <NumberInput
                          value={
                            props.values.cashAmount
                              ? parseFloat(props.values.cashAmount)
                              : undefined
                          }
                          onChange={(value) => {
                            const numValue = value ?? 0;
                            const amountValue = props.values.amount
                              ? parseFloat(props.values.amount)
                              : 0;
                            const clampedValue = Math.max(amountValue, numValue);

                            props.handlers.setField('cashAmount')(clampedValue.toString());
                          }}
                          placeholder={t('financialOperations.modal.fields.cashAmountPlaceholder')}
                          min={props.values.amount ? parseFloat(props.values.amount) : 0}
                          step={0.01}
                          controls={false}
                          status={props.errors.cashAmount ? 'error' : undefined}
                          style={{ width: '100%', paddingRight: '40px' }}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                          {getCurrencySymbol(club.currency)}
                        </span>
                      </div>
                      {props.errors.cashAmount && (
                        <FieldError>{props.errors.cashAmount}</FieldError>
                      )}
                    </FieldContent>
                  </Field>

                  <Field>
                    <FieldLabel>{t('financialOperations.modal.fields.change')}</FieldLabel>
                    <FieldContent>
                      <div className="relative w-full">
                        <NumberInput
                          value={
                            props.values.cashAmount && props.values.amount
                              ? Math.max(
                                  0,
                                  parseFloat(props.values.cashAmount || '0') -
                                    parseFloat(props.values.amount || '0')
                                )
                              : undefined
                          }
                          placeholder="—"
                          min={0}
                          step={0.01}
                          controls={false}
                          disabled
                          style={{ width: '100%', paddingRight: '40px' }}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                          {getCurrencySymbol(club.currency)}
                        </span>
                      </div>
                    </FieldContent>
                  </Field>
                </div>
              )}

              {(!isTopUp || isAdjustRealBalance || isRefundTransaction || isCreditBonus) && (
                <>
                  <Field>
                    <FieldLabel>{t('transactions.view.tags')}</FieldLabel>
                    <FieldContent>
                      <LazyLoadSelect
                        mode="multiple"
                        value={props.values.tagIds}
                        onChange={(value) => props.handlers.setField('tagIds')(value as string[])}
                        placeholder={t('transactions.filters.tagsPlaceholder')}
                        maxTagCount="responsive"
                        style={{ width: '100%' }}
                        loadPage={props.loadTagsPage}
                        loadOne={props.loadTagOne}
                      />
                    </FieldContent>
                  </Field>

                  <Field>
                    <FieldLabel>
                      {t('financialOperations.modal.fields.reason')}
                      {isReasonRequired && <span className="text-destructive ml-1">*</span>}
                    </FieldLabel>
                    <FieldContent>
                      <Input.TextArea
                        value={props.values.reason}
                        onChange={(e) => props.handlers.setField('reason')(e.target.value)}
                        placeholder={t('financialOperations.modal.fields.reasonPlaceholder')}
                        rows={3}
                        status={props.errors.reason ? 'error' : undefined}
                        style={{ width: '100%' }}
                      />
                      {props.errors.reason && <FieldError>{props.errors.reason}</FieldError>}
                    </FieldContent>
                  </Field>
                </>
              )}
            </FieldGroup>
          </FieldSet>
          </div>

          <DialogFooter className="p-6 pt-4 border-t">
            <div className="flex items-center justify-end gap-3 w-full">
              <Button type="button" variant="outline" onClick={props.handlers.close}>
                {t('financialOperations.modal.actions.cancel')}
              </Button>

              <Button
                type="button"
                variant="brand"
                onClick={handleSave}
                disabled={props.isSaving || isConnectingToCashbox}
              >
                {isConnectingToCashbox ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Соединение с кассой...</span>
                  </span>
                ) : props.isSaving ? (
                  t('common.loading')
                ) : isRefundTransaction ? (
                  t('financialOperations.modal.actions.refund')
                ) : isDebitOperation ? (
                  t('financialOperations.modal.actions.debitSave')
                ) : (
                  t('financialOperations.modal.actions.save')
                )}
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
