import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as React from 'react';
import { useIntl } from 'react-intl';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { Input, Switch } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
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
  FieldLegend,
  Select,
} from '@/src/components';
import type { Provider } from '../types';
import { CreditCard, Receipt } from 'lucide-react';
import { PaymentProviderCode, CashboxAdapter } from '@graphql/generated/graphql';
import { formatEnumLabel } from '@/src/components';

const CASHBOX_ADAPTER_COUNTRIES: Record<CashboxAdapter, string[]> = {
  [CashboxAdapter.Kkm]: ['RU'],
  [CashboxAdapter.Printer]: ['AE'],
};

export interface ProviderModalViewProps {
  isOpen: boolean;
  provider: Provider | null | undefined;
  providerType: 'payment' | 'cashbox' | null;
  mode: 'create' | 'edit';
  loading: boolean;
  handlers: {
    onClose: () => void;
    setProviderType: (type: 'payment' | 'cashbox' | null) => void;
  };
  paymentModal: ReturnType<
    typeof import('../hooks/useProviderModal').useProviderModal
  >['paymentModal'];
  cashboxModal: ReturnType<
    typeof import('../hooks/useProviderModal').useProviderModal
  >['cashboxModal'];
}
export function ProviderModalView(props: ProviderModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number | boolean>) =>
    intl.formatMessage({ id }, values);

  const dialogContentRef = useRef<HTMLDivElement>(null);

  const [showSecrets, setShowSecrets] = useState(false);
  const [providerTypeError, setProviderTypeError] = useState<string | null>(null);

  const isOpen = props.isOpen || props.paymentModal.meta.open || props.cashboxModal.meta.open;
  const isPayment = props.providerType === 'payment';
  const isCashbox = props.providerType === 'cashbox';

  const paymentProps = props.paymentModal;
  const cashboxProps = props.cashboxModal;

  const isStripe = isPayment && paymentProps.values.providerCode === PaymentProviderCode.Stripe;
  const isCloudPayments =
    isPayment && paymentProps.values.providerCode === PaymentProviderCode.Cloudpayments;

  const webhookUrl =
    props.providerType === 'payment' && props.provider?.type === 'payment'
      ? props.provider.data.webhookUrl
      : null;

  const handleCopyWebhookUrl = () => {
    if (!webhookUrl) return;
    void navigator.clipboard.writeText(webhookUrl);
  };

  const renderWebhookUrlFieldValue = () => {
    if (props.mode === 'create') {
      return (
        <div className="text-xs text-muted-foreground">
          {t('providers.payment.modal.fields.webhookUrlHintAfterSave')}
        </div>
      );
    }

    return (
      <div className="flex items-start gap-2">
        <div
          className="min-w-0 flex-1 rounded-md border bg-muted px-3 py-2 font-mono text-xs leading-5 break-all select-all"
          aria-label={t('providers.payment.modal.fields.webhookUrl')}
        >
          {webhookUrl ?? ''}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopyWebhookUrl}
          disabled={!webhookUrl}
        >
          <Copy className="w-3 h-3" />
          {t('providers.payment.modal.actions.copy')}
        </Button>
      </div>
    );
  };

  const filteredCountries = useMemo(() => {
    if (!isCashbox || !cashboxProps.values.adapter) {
      return cashboxProps.meta.availableCountries;
    }

    const allowedCountryCodes =
      CASHBOX_ADAPTER_COUNTRIES[cashboxProps.values.adapter as CashboxAdapter] ?? [];

    return cashboxProps.meta.availableCountries.filter((country) =>
      allowedCountryCodes.includes(country.code)
    );
  }, [isCashbox, cashboxProps.values.adapter, cashboxProps.meta.availableCountries]);

  // Reset country if it doesn't match the selected adapter
  useEffect(() => {
    if (isCashbox && cashboxProps.values.adapter && cashboxProps.values.countryCode) {
      const allowedCountryCodes =
        CASHBOX_ADAPTER_COUNTRIES[cashboxProps.values.adapter as CashboxAdapter] ?? [];

      if (!allowedCountryCodes.includes(cashboxProps.values.countryCode)) {
        cashboxProps.handlers.setField('countryCode')(null);
      }
    }
  }, [
    isCashbox,
    cashboxProps.values.adapter,
    cashboxProps.values.countryCode,
    cashboxProps.handlers,
  ]);

  const handleSave = () => {
    if (!props.providerType) {
      setProviderTypeError(t('providers.modal.errors.typeRequired'));

      return;
    }

    setProviderTypeError(null);

    if (isPayment) {
      const result = paymentProps.validate();

      if (!result.ok) {
        return;
      }

      void paymentProps.handlers.save();
    } else if (isCashbox) {
      const result = cashboxProps.validate();

      if (!result.ok) {
        return;
      }

      void cashboxProps.handlers.save();
    }
  };

  const getHeaderIcon = () => {
    if (isPayment) return <CreditCard size={24} />;
    if (isCashbox) return <Receipt size={24} />;

    return <CreditCard size={24} />;
  };

  const getHeaderTitle = () => {
    if (isPayment) {
      return paymentProps.meta.mode === 'create'
        ? t('providers.payment.modal.createTitle')
        : t('providers.payment.modal.editTitle');
    }

    if (isCashbox) {
      return cashboxProps.meta.mode === 'create'
        ? t('providers.cashbox.modal.createTitle')
        : t('providers.cashbox.modal.editTitle');
    }

    return t('providers.modal.createTitle');
  };

  const getHeaderDescription = () => {
    if (isPayment) {
      return t('providers.payment.modal.editDescription');
    }

    if (isCashbox) {
      return t('providers.cashbox.modal.editDescription');
    }

    return t('providers.modal.editDescription');
  };

  const getLoading = () => {
    if (isPayment) return paymentProps.meta.loading;
    if (isCashbox) return cashboxProps.meta.loading;

    return false;
  };

  return (
    <Dialog open={isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              {getHeaderIcon()}
            </div>
            <div>
              <DialogTitle>{getHeaderTitle()}</DialogTitle>
              <DialogDescription>{getHeaderDescription()}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="flex-1 min-h-0 overflow-y-auto"
          >
            <div className="px-6 py-4 space-y-6">
              <FieldSet>
                <FieldGroup>
                  <Field>
                    <FieldLabel>{t('providers.modal.fields.type')}</FieldLabel>
                    <Select
                      placeholder={t('providers.modal.fields.typePlaceholder')}
                      value={props.providerType}
                      onChange={(value) => {
                        props.handlers.setProviderType(value);
                        setProviderTypeError(null);
                      }}
                      disabled={false}
                      options={[
                        {
                          value: 'payment',
                          label: (
                            <div className="flex items-center gap-2">
                              <CreditCard className="h-4 w-4" />
                              <span>{t('providers.modal.types.payment')}</span>
                            </div>
                          ),
                        },
                        {
                          value: 'cashbox',
                          label: (
                            <div className="flex items-center gap-2">
                              <Receipt className="h-4 w-4" />
                              <span>{t('providers.modal.types.cashbox')}</span>
                            </div>
                          ),
                        },
                      ]}
                      className="w-full"
                      status={providerTypeError ? 'error' : undefined}
                    />
                    {providerTypeError && <FieldError>{providerTypeError}</FieldError>}
                  </Field>
                </FieldGroup>
              </FieldSet>

              {isPayment ? (
                <>
                  <FieldSet>
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="provider-name">
                          {t('providers.payment.modal.fields.name')}{' '}
                          <span className="text-destructive">*</span>
                        </FieldLabel>
                        <Input
                          id="provider-name"
                          value={paymentProps.values.name}
                          onChange={(e) => paymentProps.handlers.setField('name')(e.target.value)}
                          placeholder={t('providers.payment.modal.fields.namePlaceholder')}
                          disabled={false}
                          status={paymentProps.errors.name ? 'error' : undefined}
                        />
                        {paymentProps.errors.name && (
                          <FieldError>{paymentProps.errors.name}</FieldError>
                        )}
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="provider-code">
                          {t('providers.payment.modal.fields.providerCode')}{' '}
                          <span className="text-destructive">*</span>
                        </FieldLabel>
                        <Select
                          id="provider-code"
                          placeholder={t('providers.payment.modal.fields.providerCodePlaceholder')}
                          value={paymentProps.values.providerCode ?? undefined}
                          onChange={(value) =>
                            paymentProps.handlers.setField('providerCode')(value)
                          }
                          disabled={false}
                          options={paymentProps.meta.availableProviders.map((p) => ({
                            value: p.code,
                            label: formatEnumLabel(intl, PaymentProviderCode, p.code),
                          }))}
                          style={{ width: '100%' }}
                          status={paymentProps.errors.providerCode ? 'error' : undefined}
                        />
                        {paymentProps.errors.providerCode && (
                          <FieldError>{paymentProps.errors.providerCode}</FieldError>
                        )}
                      </Field>
                    </FieldGroup>
                  </FieldSet>

                  {isCloudPayments && (
                    <FieldSet>
                      <FieldLegend>
                        {t('providers.payment.modal.fields.cloudpaymentsSettings')}
                      </FieldLegend>
                      <FieldGroup>
                        <Field>
                          <FieldLabel htmlFor="cp-public-id">
                            {t('providers.payment.modal.fields.cloudpaymentsPublicId')}
                            <span className="text-destructive ml-1">*</span>
                          </FieldLabel>
                          <Input
                            id="cp-public-id"
                            value={paymentProps.values.cloudpaymentsPublicId}
                            onChange={(e) =>
                              paymentProps.handlers.setField('cloudpaymentsPublicId')(
                                e.target.value
                              )
                            }
                            placeholder={t(
                              'providers.payment.modal.fields.cloudpaymentsPublicIdPlaceholder'
                            )}
                            disabled={false}
                            status={paymentProps.errors.cloudpaymentsPublicId ? 'error' : undefined}
                          />
                          {paymentProps.errors.cloudpaymentsPublicId && (
                            <FieldError>{paymentProps.errors.cloudpaymentsPublicId}</FieldError>
                          )}
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="cp-api-secret">
                            {t('providers.payment.modal.fields.cloudpaymentsApiSecret')}
                            <span className="text-destructive ml-1">*</span>
                          </FieldLabel>
                          <div className="relative">
                            <Input
                              id="cp-api-secret"
                              type={showSecrets ? 'text' : 'password'}
                              value={paymentProps.values.cloudpaymentsApiSecret}
                              onChange={(e) =>
                                paymentProps.handlers.setField('cloudpaymentsApiSecret')(
                                  e.target.value
                                )
                              }
                              placeholder={t(
                                'providers.payment.modal.fields.cloudpaymentsApiSecretPlaceholder'
                              )}
                              disabled={false}
                              status={
                                paymentProps.errors.cloudpaymentsApiSecret ? 'error' : undefined
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
                              onClick={() => setShowSecrets(!showSecrets)}
                            >
                              {showSecrets ? <EyeOff size={14} /> : <Eye size={14} />}
                            </Button>
                          </div>
                          {paymentProps.errors.cloudpaymentsApiSecret && (
                            <FieldError>{paymentProps.errors.cloudpaymentsApiSecret}</FieldError>
                          )}
                        </Field>

                        <Field>
                          <FieldLabel>{t('providers.payment.modal.fields.webhookUrl')}</FieldLabel>
                          {renderWebhookUrlFieldValue()}
                        </Field>
                      </FieldGroup>
                    </FieldSet>
                  )}

                  {isStripe && (
                    <>
                      <FieldSet>
                        <FieldLegend>
                          {t('providers.payment.modal.fields.stripeSettings')}
                        </FieldLegend>
                        <FieldGroup>
                          <Field>
                            <FieldLabel htmlFor="stripe-publishable-key">
                              {t('providers.payment.modal.fields.stripePublishableKey')}{' '}
                              <span className="text-destructive">*</span>
                            </FieldLabel>
                            <Input
                              id="stripe-publishable-key"
                              value={paymentProps.values.stripePublishableKey}
                              onChange={(e) =>
                                paymentProps.handlers.setField('stripePublishableKey')(
                                  e.target.value
                                )
                              }
                              placeholder={t(
                                'providers.payment.modal.fields.stripePublishableKeyPlaceholder'
                              )}
                              disabled={false}
                              status={
                                paymentProps.errors.stripePublishableKey ? 'error' : undefined
                              }
                            />
                            {paymentProps.errors.stripePublishableKey && (
                              <FieldError>{paymentProps.errors.stripePublishableKey}</FieldError>
                            )}
                          </Field>

                          <Field>
                            <FieldLabel htmlFor="stripe-secret-key">
                              {t('providers.payment.modal.fields.stripeSecretKey')}{' '}
                              <span className="text-destructive">*</span>
                            </FieldLabel>
                            <div className="relative">
                              <Input
                                id="stripe-secret-key"
                                type={showSecrets ? 'text' : 'password'}
                                value={paymentProps.values.stripeSecretKey}
                                onChange={(e) =>
                                  paymentProps.handlers.setField('stripeSecretKey')(e.target.value)
                                }
                                placeholder={t(
                                  'providers.payment.modal.fields.stripeSecretKeyPlaceholder'
                                )}
                                disabled={false}
                                status={paymentProps.errors.stripeSecretKey ? 'error' : undefined}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
                                onClick={() => setShowSecrets(!showSecrets)}
                              >
                                {showSecrets ? <EyeOff size={14} /> : <Eye size={14} />}
                              </Button>
                            </div>
                            {paymentProps.errors.stripeSecretKey && (
                              <FieldError>{paymentProps.errors.stripeSecretKey}</FieldError>
                            )}
                          </Field>

                          <Field>
                            <FieldLabel htmlFor="stripe-webhook-secret">
                              {t('providers.payment.modal.fields.stripeWebhookSecret')}{' '}
                              <span className="text-destructive">*</span>
                            </FieldLabel>
                            <div className="relative">
                              <Input
                                id="stripe-webhook-secret"
                                type={showSecrets ? 'text' : 'password'}
                                value={paymentProps.values.stripeWebhookSecret}
                                onChange={(e) =>
                                  paymentProps.handlers.setField('stripeWebhookSecret')(
                                    e.target.value
                                  )
                                }
                                placeholder={t(
                                  'providers.payment.modal.fields.stripeWebhookSecretPlaceholder'
                                )}
                                disabled={false}
                                status={
                                  paymentProps.errors.stripeWebhookSecret ? 'error' : undefined
                                }
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
                                onClick={() => setShowSecrets(!showSecrets)}
                              >
                                {showSecrets ? <EyeOff size={14} /> : <Eye size={14} />}
                              </Button>
                            </div>
                            {paymentProps.errors.stripeWebhookSecret && (
                              <FieldError>{paymentProps.errors.stripeWebhookSecret}</FieldError>
                            )}
                          </Field>

                          <Field>
                            <FieldLabel>
                              {t('providers.payment.modal.fields.webhookUrl')}
                            </FieldLabel>
                            {renderWebhookUrlFieldValue()}
                          </Field>
                        </FieldGroup>
                      </FieldSet>

                      <FieldSet>
                        <FieldLegend>
                          {t('providers.payment.modal.fields.stripeApplePaySettings')}
                        </FieldLegend>
                        <FieldGroup>
                          <Field>
                            <div className="flex items-center justify-between">
                              <FieldLabel htmlFor="stripe-apple-pay-enabled">
                                {t('providers.payment.modal.fields.stripeApplePayEnabled')}
                              </FieldLabel>
                              <Switch
                                id="stripe-apple-pay-enabled"
                                checked={paymentProps.values.stripeApplePayEnabled}
                                onChange={(checked) =>
                                  paymentProps.handlers.setField('stripeApplePayEnabled')(checked)
                                }
                                disabled={false}
                              />
                            </div>
                          </Field>

                          {paymentProps.values.stripeApplePayEnabled && (
                            <>
                              <Field>
                                <FieldLabel htmlFor="stripe-apple-pay-merchant-id">
                                  {t('providers.payment.modal.fields.stripeApplePayMerchantId')}{' '}
                                  <span className="text-destructive">*</span>
                                </FieldLabel>
                                <Input
                                  id="stripe-apple-pay-merchant-id"
                                  value={paymentProps.values.stripeApplePayMerchantId}
                                  onChange={(e) =>
                                    paymentProps.handlers.setField('stripeApplePayMerchantId')(
                                      e.target.value
                                    )
                                  }
                                  placeholder={t(
                                    'providers.payment.modal.fields.stripeApplePayMerchantIdPlaceholder'
                                  )}
                                  disabled={false}
                                  status={
                                    paymentProps.errors.stripeApplePayMerchantId
                                      ? 'error'
                                      : undefined
                                  }
                                />
                                {paymentProps.errors.stripeApplePayMerchantId && (
                                  <FieldError>
                                    {paymentProps.errors.stripeApplePayMerchantId}
                                  </FieldError>
                                )}
                              </Field>
                            </>
                          )}
                        </FieldGroup>
                      </FieldSet>
                    </>
                  )}
                </>
              ) : isCashbox ? (
                <>
                  <FieldSet>
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="cashbox-adapter">
                          {t('providers.cashbox.modal.fields.adapter')}
                          <span className="text-destructive ml-1">*</span>
                        </FieldLabel>
                        <Select
                          id="cashbox-adapter"
                          placeholder={t('providers.cashbox.modal.fields.adapterPlaceholder')}
                          value={cashboxProps.values.adapter ?? undefined}
                          onChange={(value) => cashboxProps.handlers.setField('adapter')(value)}
                          disabled={false}
                          options={cashboxProps.meta.availableProviders.map((p) => ({
                            value: p.adapter,
                            label: formatEnumLabel(
                              intl,
                              CashboxAdapter,
                              p.adapter as CashboxAdapter
                            ),
                          }))}
                          style={{ width: '100%' }}
                          status={cashboxProps.errors.adapter ? 'error' : undefined}
                        />
                        {cashboxProps.errors.adapter && (
                          <FieldError>{cashboxProps.errors.adapter}</FieldError>
                        )}
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="cashbox-country">
                          {t('providers.cashbox.modal.fields.countryCode')}
                          <span className="text-destructive ml-1">*</span>
                        </FieldLabel>
                        <Select
                          id="cashbox-country"
                          placeholder={t('providers.cashbox.modal.fields.countryCodePlaceholder')}
                          value={cashboxProps.values.countryCode ?? undefined}
                          onChange={(value) => cashboxProps.handlers.setField('countryCode')(value)}
                          disabled={false}
                          showSearch={{ optionFilterProp: 'label' }}
                          options={filteredCountries.map((country) => ({
                            value: country.code,
                            label: country.names.global || country.names.local,
                          }))}
                          style={{ width: '100%' }}
                          status={cashboxProps.errors.countryCode ? 'error' : undefined}
                        />
                        {cashboxProps.errors.countryCode && (
                          <FieldError>{cashboxProps.errors.countryCode}</FieldError>
                        )}
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="cashbox-cashier">
                          {t('providers.cashbox.modal.fields.cashierValue')}
                          <span className="text-destructive ml-1">*</span>
                        </FieldLabel>
                        <Input
                          id="cashbox-cashier"
                          value={cashboxProps.values.cashierValue}
                          onChange={(e) =>
                            cashboxProps.handlers.setField('cashierValue')(e.target.value)
                          }
                          placeholder={t('providers.cashbox.modal.fields.cashierValuePlaceholder')}
                          disabled={false}
                          status={cashboxProps.errors.cashierValue ? 'error' : undefined}
                        />
                        {cashboxProps.errors.cashierValue && (
                          <FieldError>{cashboxProps.errors.cashierValue}</FieldError>
                        )}
                      </Field>
                    </FieldGroup>
                  </FieldSet>
                </>
              ) : null}
            </div>
          </form>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {t('actions.cancel')}
            </Button>
            <Button type="button" variant="brand" onClick={handleSave} disabled={getLoading()}>
              {getLoading()
                ? isPayment
                  ? t('providers.payment.modal.actions.saving')
                  : isCashbox
                    ? t('providers.cashbox.modal.actions.saving')
                    : t('common.loading')
                : isPayment
                  ? t('providers.payment.modal.actions.save')
                  : isCashbox
                    ? t('providers.cashbox.modal.actions.save')
                    : t('providers.modal.actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
