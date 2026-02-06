import React from 'react';
import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import { CreateClientModal, type CreateClientFormState } from '../client-register';
import { useClientSelect } from './hooks/useClientSelect';
import { ClientSelectView } from './views/ClientSelectView';
import type { ClientSelectOption } from './types';

export { CREATE_CLIENT_VALUE, UNKNOWN_GUEST_VALUE, type ClientSelectOption } from './types';

export interface ClientSelectProps extends Omit<
  SelectProps,
  'showSearch' | 'onPopupScroll' | 'onChange' | 'labelRender' | 'options' | 'loading'
> {
  placeholder?: string;
  hideCreateClient?: boolean;
  hideUnknownGuest?: boolean;
  onCreateClient?: (data: CreateClientFormState) => Promise<string | void>;
  onChange?: (value: string | string[] | null) => void;
  onFreshClientData?: (data: {
    playerId: string;
    gamingBalanceMinor: number;
    bonusBalanceMinor: number;
  }) => void;
  customLabelRender?: boolean;
  additionalOptions?: ClientSelectOption[];
}

export function ClientSelect({
  placeholder,
  onOpenChange,
  hideCreateClient = false,
  hideUnknownGuest = false,
  onCreateClient,
  onChange,
  onFreshClientData,
  value,
  mode,
  customLabelRender = false,
  additionalOptions = [],
  ...selectProps
}: ClientSelectProps): ReactNode {
  const model = useClientSelect({
    value,
    mode,
    hideCreateClient,
    hideUnknownGuest,
    additionalOptions,
    onCreateClient,
    onChange,
    onFreshClientData,
    onOpenChange,
    customLabelRender,
  });

  return (
    <>
      <ClientSelectView
        {...selectProps}
        mode={mode}
        value={value}
        placeholder={placeholder}
        customLabelRender={customLabelRender}
        hideCreateClient={hideCreateClient}
        hideUnknownGuest={hideUnknownGuest}
        additionalOptions={model.additionalOptions}
        lazy={model.lazy}
        selectedOption={model.selectedOption}
        currencyMultiplier={model.currencyMultiplier}
        currency={model.currency}
        onOpenCreateClientModal={model.createClientModal.open}
        onOpenChange={model.handlers.onOpenChange}
        onSelect={model.handlers.onSelect}
        onChange={model.handlers.onChange}
      />

      {model.createClientModal.canShow && (
        <CreateClientModal
          isOpen={model.createClientModal.isOpen}
          onClose={model.createClientModal.close}
          onCreateClient={onCreateClient}
          onSuccess={model.createClientModal.onSuccess}
          clubId={model.clubId}
        />
      )}
    </>
  );
}
