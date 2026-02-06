import React from 'react';
import type { ReactNode } from 'react';
import { useIntroForm } from './hooks/useIntroForm';
import { IntroView } from './views/IntroView';

export function Intro(): ReactNode {
  const form = useIntroForm();

  return (
    <IntroView
      email={form.email}
      countryCode={form.countryCode}
      emailError={form.emailError}
      loading={form.loading}
      countryOptions={form.countryOptions}
      onEmailChange={form.onEmailChange}
      onCountryChange={form.onCountryChange}
      onSubmit={(e) => {
        void form.onSubmit(e);
      }}
    />
  );
}
