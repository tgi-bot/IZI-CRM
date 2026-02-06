import { useCallback, useReducer } from 'react';
import { useIntl } from 'react-intl';
import { useSuspenseQuery } from '@apollo/client/react';
import {
  ClubBasicFieldsFragment,
  CountriesDocument,
  type ClubFeature,
} from '@graphql/generated/graphql';
import { type ClubDataFormState } from '../types';
import { BasicFieldsValidationErrors, validateBasicFields } from '../utils/validateBasicFields';
import {
  getCurrencyByCountryCode,
  getSupportedCurrencies,
  getTimezoneOptions,
} from '@/src/components';

const CLUB_DATA_FORM_DEFAULT_STATE: ClubDataFormState = {
  name: '',
  contactPhone: '',
  countryCode: '',
  city: '',
  address: '',
  addressHint: '',
  schedule: '',
  description: '',
  currency: '',
  timezone: '',
  coordinates: undefined,
  features: [],
  errors: {},
};

type ClubDataFormNonErrorsField = Exclude<keyof ClubDataFormState, 'errors'>;

type ClubDataFormAction =
  | { type: 'setField'; field: 'errors'; value: BasicFieldsValidationErrors }
  | {
      type: 'setField';
      field: ClubDataFormNonErrorsField;
      value: ClubDataFormState[ClubDataFormNonErrorsField];
    };

function reducer(state: ClubDataFormState, action: ClubDataFormAction): ClubDataFormState {
  if (action.type !== 'setField') return state;

  if (action.field === 'errors') {
    return { ...state, errors: action.value };
  }

  const nextErrors =
    action.field in state.errors ? { ...state.errors, [action.field]: undefined } : state.errors;

  return { ...state, [action.field]: action.value, errors: nextErrors };
}

/**
 * useBasicFieldsForm
 *
 * Step-1 form: state, validation, derived options, submit.
 */
export function useBasicFieldsForm({ clubBasic }: { clubBasic?: ClubBasicFieldsFragment }) {
  const intl = useIntl();
  const { data: countriesData } = useSuspenseQuery(CountriesDocument);

  const [state, dispatch] = useReducer(reducer, {
    ...CLUB_DATA_FORM_DEFAULT_STATE,
    ...clubBasic,
  });

  const setField = useCallback(
    <K extends ClubDataFormNonErrorsField>(field: K, value: ClubDataFormState[K]) => {
      dispatch({ type: 'setField', field, value });
    },
    []
  );
  const setErrors = useCallback((errors: BasicFieldsValidationErrors) => {
    dispatch({ type: 'setField', field: 'errors', value: errors });
  }, []);

  const validate = useCallback(() => {
    const result = validateBasicFields(state, intl);

    if (result.ok === false) {
      setErrors(result.errors);
    }

    return result;
  }, [state, setErrors, intl]);

  const countryOptions = countriesData?.countries?.items ?? [];

  const options = {
    countries: countryOptions,
    currencies: getSupportedCurrencies(),
    timezones: getTimezoneOptions(intl),
  };

  const onCountryCodeChange = (value: string) => {
    setField('countryCode', value);
    setField('currency', getCurrencyByCountryCode(value));
  };

  const onFeaturesToggle = (feature: ClubFeature) => {
    const next = state.features.includes(feature)
      ? state.features.filter((f) => f !== feature)
      : [...state.features, feature];

    setField('features', next);
  };

  const { errors, ...values } = state;

  return {
    values,
    errors,
    options,
    onNameChange: (value: string) => setField('name', value),
    onContactPhoneChange: (value: string) => setField('contactPhone', value),
    onCountryCodeChange,
    onCityChange: (value: string) => setField('city', value),
    onAddressChange: (value: string) => setField('address', value),
    onAddressHintChange: (value: string) => setField('addressHint', value),
    onScheduleChange: (value: string) => setField('schedule', value),
    onDescriptionChange: (value: string) => setField('description', value),
    onCurrencyChange: (value: string) => setField('currency', value),
    onTimezoneChange: (value: string) => setField('timezone', value),
    onCoordinatesChange: (coords: { lat: number; lon: number }) => setField('coordinates', coords),
    onFeaturesToggle,
    validate,
  };
}
