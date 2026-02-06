import React, { memo, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { ClubFeature } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import {
  PhoneInput,
  Map,
  Field,
  FieldLabel,
  FieldContent,
  FieldError,
  FieldDescription,
} from '@/src/components';
import { useBasicFieldsForm } from '../hooks/useBasicFieldsForm';
import { Checkbox, Select } from 'antd';
import { formatEnumLabel } from '@/src/components';

const MemoMap = memo(Map);

type ClubDataFormViewProps = ReturnType<typeof useBasicFieldsForm>;

export function ClubDataFormView(props: ClubDataFormViewProps): ReactNode {
  const intl = useIntl();
  const allErrors = props.errors ?? {};

  const coordinatesArray = useMemo(() => {
    return props.values.coordinates
      ? ([props.values.coordinates.lon, props.values.coordinates.lat] as [number, number])
      : undefined;
  }, [props.values.coordinates?.lon, props.values.coordinates?.lat]);

  const handleCoordinatesChange = useCallback(
    (coords: [number, number]) => {
      props.onCoordinatesChange({ lon: coords[0], lat: coords[1] });
    },
    [props.onCoordinatesChange]
  );

  return (
    <div className="space-y-6">
      <Field>
        <FieldLabel htmlFor="club-name">
          {intl.formatMessage({ id: 'clubs.form.name' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <Input
            id="club-name"
            value={props.values.name}
            onChange={(e) => props.onNameChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.namePlaceholder' })}
            status={allErrors.name ? 'error' : undefined}
          />
          {allErrors.name && <FieldError>{allErrors.name}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-phone">
          {intl.formatMessage({ id: 'clubs.form.phone' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <PhoneInput
            id="club-phone"
            value={props.values.contactPhone}
            onChange={(value) => props.onContactPhoneChange(value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.phonePlaceholder' })}
            isInvalid={!!allErrors.contactPhone}
          />
          {allErrors.contactPhone && <FieldError>{allErrors.contactPhone}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel>
          {intl.formatMessage({ id: 'clubs.form.map' })} <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <MemoMap
            coordinates={coordinatesArray}
            onCoordinatesChange={handleCoordinatesChange}
            showGeolocation
          />
          {allErrors.coordinates && <FieldError>{allErrors.coordinates}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-country">
          {intl.formatMessage({ id: 'clubs.form.country' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldDescription>
          {intl.formatMessage({ id: 'clubs.form.countryDescription' })}
        </FieldDescription>
        <FieldContent>
          <Select
            showSearch={{ optionFilterProp: 'label' }}
            status={allErrors.countryCode ? 'error' : undefined}
            value={props.values.countryCode || undefined}
            onChange={props.onCountryCodeChange}
            placeholder={intl.formatMessage({ id: 'clubs.form.countryPlaceholder' })}
            options={props.options.countries.map((country) => ({
              value: String(country.code),
              label: country.names.global || country.names.local,
            }))}
            style={{ width: '100%' }}
          />
          {allErrors.countryCode && <FieldError>{allErrors.countryCode}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-city">
          {intl.formatMessage({ id: 'clubs.form.city' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <Input
            id="club-city"
            value={props.values.city}
            onChange={(e) => props.onCityChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.cityPlaceholder' })}
            status={allErrors.city ? 'error' : undefined}
          />
          {allErrors.city && <FieldError>{allErrors.city}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-address">
          {intl.formatMessage({ id: 'clubs.form.address' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <Input
            id="club-address"
            value={props.values.address}
            onChange={(e) => props.onAddressChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.addressPlaceholder' })}
            status={allErrors.address ? 'error' : undefined}
          />
          {allErrors.address && <FieldError>{allErrors.address}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-address-hint">
          {intl.formatMessage({ id: 'clubs.form.addressHint' })}
        </FieldLabel>
        <FieldContent>
          <Input
            id="club-address-hint"
            value={props.values.addressHint}
            onChange={(e) => props.onAddressHintChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.addressHintPlaceholder' })}
          />
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-currency">
          {intl.formatMessage({ id: 'clubs.form.currency' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <Select
            showSearch={{
              optionFilterProp: 'label',
            }}
            status={allErrors.currency ? 'error' : undefined}
            value={props.values.currency || undefined}
            onChange={props.onCurrencyChange}
            placeholder={intl.formatMessage({ id: 'clubs.form.currency' })}
            options={props.options.currencies.map((currency) => ({
              value: currency,
              label: currency,
            }))}
            style={{ width: '100%' }}
          />
          {allErrors.currency && <FieldError>{allErrors.currency}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-timezone">
          {intl.formatMessage({ id: 'clubs.form.timezone' })}{' '}
          <span className="text-destructive">*</span>
        </FieldLabel>
        <FieldContent>
          <Select
            showSearch={{
              optionFilterProp: 'label',
            }}
            status={allErrors.timezone ? 'error' : undefined}
            value={props.values.timezone || undefined}
            onChange={props.onTimezoneChange}
            placeholder={intl.formatMessage({ id: 'clubs.form.timezonePlaceholder' })}
            options={props.options.timezones}
            style={{ width: '100%' }}
          />
          {allErrors.timezone && <FieldError>{allErrors.timezone}</FieldError>}
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-schedule">
          {intl.formatMessage({ id: 'clubs.form.schedule' })}
        </FieldLabel>
        <FieldContent>
          <Input
            id="club-schedule"
            value={props.values.schedule}
            onChange={(e) => props.onScheduleChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.schedulePlaceholder' })}
          />
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel htmlFor="club-description">
          {intl.formatMessage({ id: 'clubs.form.description' })}
        </FieldLabel>
        <FieldContent>
          <Input.TextArea
            id="club-description"
            value={props.values.description}
            onChange={(e) => props.onDescriptionChange(e.target.value)}
            placeholder={intl.formatMessage({ id: 'clubs.form.descriptionPlaceholder' })}
            rows={4}
          />
        </FieldContent>
      </Field>

      <Field>
        <FieldLabel>{intl.formatMessage({ id: 'clubs.form.features' })}</FieldLabel>
        <FieldContent>
          <div className="space-y-2">
            {(
              [
                ClubFeature.Chips,
                ClubFeature.Hookah,
                ClubFeature.AlcoholDrinks,
                ClubFeature.EnergeticDrinks,
              ] as const
            ).map((feature) => (
              <label key={feature} className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={props.values.features.includes(feature)}
                  onChange={() => props.onFeaturesToggle(feature)}
                />
                <span className="text-sm">{formatEnumLabel(intl, ClubFeature, feature)}</span>
              </label>
            ))}
          </div>
        </FieldContent>
      </Field>
    </div>
  );
}
