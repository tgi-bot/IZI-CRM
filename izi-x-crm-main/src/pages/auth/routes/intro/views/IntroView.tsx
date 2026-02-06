import React from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Globe, Mail, Zap } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Button, EmailInput } from '@/src/components';
import { Select } from 'antd';
import { Field, FieldContent, FieldError, FieldLabel } from '@/src/components';

export interface IntroViewProps {
  email: string;
  countryCode: string;
  emailError: string | null;
  loading: boolean;
  countryOptions: Array<{ value: string; label: string }>;
  onEmailChange: (email: string) => void;
  onCountryChange: (countryCode: string) => void;
  onSubmit: (e: FormEvent) => void;
}
export function IntroView({
  email,
  countryCode,
  emailError,
  loading,
  countryOptions,
  onEmailChange,
  onCountryChange,
  onSubmit,
}: IntroViewProps): ReactNode {
  const intl = useIntl();

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'login.subtitle' })}
        </h2>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field>
          <FieldLabel>{intl.formatMessage({ id: 'login.selectCountry' })}</FieldLabel>
          <FieldContent>
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              value={countryCode || undefined}
              onChange={onCountryChange}
              placeholder={intl.formatMessage({ id: 'login.selectCountryPlaceholder' })}
              options={countryOptions}
              prefix={<Globe className="h-4 w-4" />}
              style={{ width: '100%' }}
            />
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel htmlFor="email">
            {intl.formatMessage({ id: 'login.emailAddress' })}
          </FieldLabel>
          <FieldContent>
            <EmailInput
              id="email"
              value={email}
              onChange={(e) => {
                onEmailChange(e.target.value);
              }}
              isInvalid={!!emailError}
              placeholder="example@email.com"
              required
              name="username"
              autoComplete="email"
              prefix={<Mail className="h-4 w-4" />}
            />
            {emailError && <FieldError>{emailError}</FieldError>}
          </FieldContent>
        </Field>

        <Button type="submit" variant="brand" size="lg" className="w-full" loading={loading}>
          <Zap className="h-4 w-4" />
          {intl.formatMessage({ id: 'login.continue' })}
        </Button>
      </form>
    </div>
  );
}
