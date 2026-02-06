import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { CreditCard, Apple, Receipt } from 'lucide-react';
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
  FieldGroup,
  FieldLabel,
  FieldSet,
  Select,
} from '@/src/components';
import type { ClubPaymentMethodConfigFormState } from '../hooks/useClubPaymentMethodConfigModal';
import type { OrganizationPaymentProviderFieldsFragment } from '@graphql/generated/graphql';
import { PaymentMethod } from '@graphql/generated/graphql';

export interface ClubPaymentMethodConfigModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  clubName: string;
  values: Omit<ClubPaymentMethodConfigFormState, 'errors'>;
  errors: ClubPaymentMethodConfigFormState['errors'];
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ClubPaymentMethodConfigFormState>(
      key: K
    ) => (value: ClubPaymentMethodConfigFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  paymentProviders: OrganizationPaymentProviderFieldsFragment[];
  cashboxProviders: Array<{ id: string; name: string }>;
}
export function ClubPaymentMethodConfigModalView(
  props: ClubPaymentMethodConfigModalViewProps
): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number | boolean>) =>
    intl.formatMessage({ id }, values);

  const dialogContentRef = useRef<HTMLDivElement>(null);

  const handleSave = () => {
    void props.handlers.onSave();
  };

  const cardProviders = props.paymentProviders.filter((p) =>
    p.enabledMethods?.includes(PaymentMethod.Card)
  );
  const applePayProviders = props.paymentProviders.filter((p) =>
    p.enabledMethods?.includes(PaymentMethod.ApplePay)
  );

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[500px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <DialogTitle>{t('paymentsConfigs.modal.title', { club: props.clubName })}</DialogTitle>
          <DialogDescription>{t('paymentsConfigs.modal.description')}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="flex-1 overflow-y-auto"
        >
          <div className="px-6 py-4 space-y-6">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel className="flex items-center gap-2">
                    <CreditCard size={16} />
                    {t('paymentsConfigs.modal.fields.card')}
                  </FieldLabel>
                  <Select
                    showSearch={{ optionFilterProp: 'label' }}
                    value={props.values.cardProviderId ?? undefined}
                    onChange={(value) => props.handlers.setField('cardProviderId')(value || null)}
                    placeholder={t('paymentsConfigs.modal.fields.cardPlaceholder')}
                    allowClear
                    options={cardProviders.map((provider) => ({
                      value: provider.id,
                      label: provider.name,
                    }))}
                    style={{ width: '100%' }}
                  />
                </Field>

                <Field>
                  <FieldLabel className="flex items-center gap-2">
                    <Apple size={16} />
                    {t('paymentsConfigs.modal.fields.applePay')}
                  </FieldLabel>
                  <Select
                    showSearch={{ optionFilterProp: 'label' }}
                    value={props.values.applePayProviderId ?? undefined}
                    onChange={(value) =>
                      props.handlers.setField('applePayProviderId')(value || null)
                    }
                    placeholder={t('paymentsConfigs.modal.fields.applePayPlaceholder')}
                    allowClear
                    options={applePayProviders.map((provider) => ({
                      value: provider.id,
                      label: provider.name,
                    }))}
                    style={{ width: '100%' }}
                  />
                </Field>

                <Field>
                  <FieldLabel className="flex items-center gap-2">
                    <Receipt size={16} />
                    {t('paymentsConfigs.modal.fields.cashbox')}
                  </FieldLabel>
                  <Select
                    showSearch={{ optionFilterProp: 'label' }}
                    value={props.values.cashboxProviderId ?? undefined}
                    onChange={(value) =>
                      props.handlers.setField('cashboxProviderId')(value || null)
                    }
                    placeholder={t('paymentsConfigs.modal.fields.cashboxPlaceholder')}
                    allowClear
                    options={props.cashboxProviders.map((provider) => ({
                      value: provider.id,
                      label: provider.name,
                    }))}
                    style={{ width: '100%' }}
                  />
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>

          <DialogFooter className="p-6 pt-4 border-t">
            <div className="flex items-center justify-end gap-3 w-full">
              <Button type="button" variant="outline" onClick={props.handlers.onClose}>
                {t('actions.cancel')}
              </Button>
              <Button type="submit" variant="brand" disabled={props.isSaving}>
                {props.isSaving
                  ? t('paymentsConfigs.modal.actions.saving')
                  : t('paymentsConfigs.modal.actions.save')}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
