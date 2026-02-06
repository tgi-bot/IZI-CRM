import React from 'react';
import type { ReactNode } from 'react';
import { usePasswordForm } from './hooks/usePasswordForm';
import { PasswordView } from './views/PasswordView';

export function LoginPassword(): ReactNode {
  const form = usePasswordForm();

  return (
    <PasswordView
      password={form.password}
      passwordError={form.passwordError}
      loading={form.loading}
      onPasswordChange={form.onPasswordChange}
      onSubmit={(e) => {
        void form.onSubmit(e);
      }}
      onGetOtp={form.onGetOtp}
      onBack={form.onBack}
    />
  );
}
