import * as React from 'react';
import type { ReactNode } from 'react';
import { Tooltip } from 'antd';
import type { SelectProps } from 'antd';
import { Coins, Gift, Mail, Phone, Plus, User } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import {
  LazyLoadSelect,
  formatCurrencyText,
  formatPhoneText,
  formatPlayerNameText,
  minorToMajor,
  useSelectOptionRender,
} from '@/src/components';
import { CREATE_CLIENT_VALUE, UNKNOWN_GUEST_VALUE, type ClientSelectOption } from '../types';
import type { UseClientSelectResult } from '../hooks/useClientSelect';

type SpecialOption = { label: string; value: string };
type ClientSelectOptionData = ClientSelectOption | SpecialOption;

function ClientSelectOptionView(props: {
  data: ClientSelectOptionData;
  t: (id: MessageKey) => string;
  onOpenCreateClientModal: () => void;
}): React.JSX.Element | null {
  const data = props.data;

  if (!data.value) return null;

  if (data.value === UNKNOWN_GUEST_VALUE) {
    return (
      <div className="flex items-center gap-3 py-2 px-1">
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-blue-600 shrink-0" />
        </div>
        <div>
          <div className="font-medium text-blue-600">
            {props.t('clientSelect.unknownGuest.label')}
          </div>
          <div className="text-xs text-muted-foreground">
            {props.t('clientSelect.unknownGuest.description')}
          </div>
        </div>
      </div>
    );
  }

  if (data.value === CREATE_CLIENT_VALUE) {
    return (
      <div
        className="flex items-center gap-3 py-2 px-1"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          props.onOpenCreateClientModal();
        }}
      >
        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
          <Plus className="w-4 h-4 text-green-600" />
        </div>
        <div>
          <div className="font-medium text-green-600">
            {props.t('clientSelect.createClient.label')}
          </div>
          <div className="text-xs text-muted-foreground">
            {props.t('clientSelect.createClient.description')}
          </div>
        </div>
      </div>
    );
  }

  const fullName = formatPlayerNameText(
    'firstName' in data ? data.firstName : undefined,
    'lastName' in data ? data.lastName : undefined,
    props.t('clientSelect.noName')
  );

  const phone = 'phone' in data ? data.phone : null;
  const email = 'email' in data ? data.email : null;

  return (
    <div className="flex items-center gap-3 py-2 px-1">
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
        <User className="w-4 h-4 text-gray-600 shrink-0" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{fullName}</div>
        <div className="space-y-0.5">
          {phone && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Phone className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{formatPhoneText(phone)}</span>
            </div>
          )}
          {email && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{email}</span>
            </div>
          )}
          {!phone && !email && (
            <div className="text-xs text-muted-foreground italic">
              {props.t('clientSelect.noContactData')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface ClientSelectViewProps extends Omit<
  SelectProps,
  'showSearch' | 'onPopupScroll' | 'onChange' | 'labelRender' | 'options' | 'loading'
> {
  placeholder?: string;
  value?: unknown;
  mode?: 'multiple' | 'tags';
  customLabelRender?: boolean;
  hideCreateClient?: boolean;
  hideUnknownGuest?: boolean;
  additionalOptions: ClientSelectOption[];
  lazy: UseClientSelectResult['lazy'];
  selectedOption: ClientSelectOption | null;
  currencyMultiplier: number | null;
  currency: string | null;
  onOpenCreateClientModal: () => void;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (value: string) => void;
  onChange?: (value: string | string[] | undefined) => void;
}

export function ClientSelectView(props: ClientSelectViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const {
    placeholder,
    value,
    mode,
    customLabelRender,
    hideCreateClient,
    hideUnknownGuest,
    additionalOptions,
    lazy,
    selectedOption,
    currencyMultiplier,
    currency,
    onOpenCreateClientModal,
    onOpenChange,
    onSelect,
    onChange,
    ...selectProps
  } = props;

  const specialOptions = React.useMemo(() => {
    const opts: SpecialOption[] = [];

    if (!hideUnknownGuest) {
      opts.push({
        value: UNKNOWN_GUEST_VALUE,
        label: t('clientSelect.unknownGuest.label'),
      });
    }

    if (!hideCreateClient) {
      opts.push({
        value: CREATE_CLIENT_VALUE,
        label: t('clientSelect.createClient.label'),
      });
    }

    return opts;
  }, [hideCreateClient, hideUnknownGuest, t]);

  const optionRender = useSelectOptionRender<ClientSelectOptionData>(
    (data) => (
      <ClientSelectOptionView data={data} t={t} onOpenCreateClientModal={onOpenCreateClientModal} />
    ),
    [t, onOpenCreateClientModal],
    { fallback: null }
  );

  const labelRender = React.useCallback(() => {
    if (!customLabelRender || mode === 'multiple' || !value) {
      return undefined;
    }

    if (value === UNKNOWN_GUEST_VALUE) {
      return (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <User className="w-3 h-3 text-blue-600 shrink-0" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm text-blue-600 truncate">
              {t('clientSelect.unknownGuest.label')}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {t('clientSelect.unknownGuest.description')}
            </div>
          </div>
        </div>
      );
    }

    if (value === CREATE_CLIENT_VALUE) {
      return undefined;
    }

    if (!selectedOption) {
      return undefined;
    }

    const fullName = formatPlayerNameText(
      selectedOption.firstName,
      selectedOption.lastName,
      t('clientSelect.noName')
    );

    const gamingBalanceMajor =
      currencyMultiplier && selectedOption.gamingBalanceMinor !== undefined
        ? minorToMajor(selectedOption.gamingBalanceMinor, currencyMultiplier)
        : null;
    const bonusBalanceMajor =
      currencyMultiplier && selectedOption.bonusBalanceMinor !== undefined
        ? minorToMajor(selectedOption.bonusBalanceMinor, currencyMultiplier)
        : null;

    return (
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <User className="w-3 h-3 text-gray-600 shrink-0" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate text-sm">{fullName}</div>
          <div className="space-y-0.5">
            {selectedOption.phone && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Phone className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{formatPhoneText(selectedOption.phone)}</span>
              </div>
            )}
            {selectedOption.email && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Mail className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{selectedOption.email}</span>
              </div>
            )}
            {(gamingBalanceMajor !== null || bonusBalanceMajor !== null) && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {gamingBalanceMajor !== null && (
                  <Tooltip title={t('clientSelect.balance.gaming')} mouseEnterDelay={0}>
                    <div className="flex items-center gap-1 cursor-help">
                      <Coins className="w-3 h-3 flex-shrink-0" />
                      <span>{formatCurrencyText(gamingBalanceMajor, currency)}</span>
                    </div>
                  </Tooltip>
                )}
                {bonusBalanceMajor !== null && (
                  <Tooltip title={t('clientSelect.balance.bonus')} mouseEnterDelay={0}>
                    <div className="flex items-center gap-1 cursor-help">
                      <Gift className="w-3 h-3 flex-shrink-0" />
                      <span>{formatCurrencyText(bonusBalanceMajor, currency)}</span>
                    </div>
                  </Tooltip>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }, [currency, currencyMultiplier, customLabelRender, mode, selectedOption, t, value]);

  const selectValue = value === CREATE_CLIENT_VALUE ? undefined : value;

  return (
    <LazyLoadSelect
      {...selectProps}
      mode={mode}
      value={selectValue}
      onChange={onChange}
      onSelect={onSelect}
      placeholder={placeholder}
      options={[...specialOptions, ...additionalOptions]}
      labelRender={customLabelRender ? labelRender : undefined}
      onOpenChange={onOpenChange}
      optionRender={optionRender}
      loadPage={lazy.loadPage}
      loadOne={lazy.loadOne}
      clearOnClose
    />
  );
}
