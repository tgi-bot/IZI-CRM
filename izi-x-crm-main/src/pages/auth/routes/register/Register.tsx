import type { ReactNode } from 'react';
import { useRegisterForm } from './hooks/useRegisterForm';
import { RegisterView } from './views/RegisterView';

export function Register(): ReactNode {
  const form = useRegisterForm();

  return (
    <RegisterView
      name={form.name}
      password={form.password}
      nameError={form.nameError}
      passwordError={form.passwordError}
      loading={form.loading}
      onNameChange={form.onNameChange}
      onPasswordChange={form.onPasswordChange}
      onSubmit={(e) => {
        void form.onSubmit(e);
      }}
      onBack={form.onBack}
    />
  );
}
