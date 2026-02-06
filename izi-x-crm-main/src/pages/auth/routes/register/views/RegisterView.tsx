import React from 'react';
import type { FormEvent, ReactNode } from 'react';
import { UserPlus, Key, User } from 'lucide-react';
import { useIntl } from 'react-intl';
import { useTheme } from '@/src/core';
import { Button, PasswordInput } from '@/src/components';
import { Input } from 'antd';
import { Field, FieldContent, FieldError, FieldLabel } from '@/src/components';

export interface RegisterViewProps {
  name: string;
  password: string;
  nameError: string | null;
  passwordError: string | null;
  loading: boolean;
  onNameChange: (name: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
}
export function RegisterView({
  name,
  password,
  nameError,
  passwordError,
  loading,
  onNameChange,
  onPasswordChange,
  onSubmit,
  onBack,
}: RegisterViewProps): ReactNode {
  const intl = useIntl();
  const { isLightTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1
          className={`text-xs font-black uppercase tracking-[0.3em] ${
            isLightTheme ? 'text-slate-600' : 'text-slate-500'
          }`}
        >
          {intl.formatMessage({ id: 'register.title' })}
        </h1>
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'register.subtitle' })}
        </h2>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field>
          <FieldLabel htmlFor="name">{intl.formatMessage({ id: 'register.name' })}</FieldLabel>
          <FieldContent>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => {
                onNameChange(e.target.value);
              }}
              status={nameError ? 'error' : undefined}
              placeholder="John Doe"
              required
              autoFocus
              autoComplete="name"
              prefix={<User className="h-4 w-4" />}
            />
            {nameError && <FieldError>{nameError}</FieldError>}
          </FieldContent>
        </Field>

        <Field>
          <FieldLabel htmlFor="password">
            {intl.formatMessage({ id: 'register.password' })}
          </FieldLabel>
          <FieldContent>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              isInvalid={!!passwordError}
              placeholder="••••••••"
              required
              autoComplete="new-password"
              prefix={<Key className="h-4 w-4" />}
            />
            {passwordError && <FieldError>{passwordError}</FieldError>}
          </FieldContent>
        </Field>

        <Button type="submit" variant="brand" size="lg" className="w-full" loading={loading}>
          <UserPlus className="h-4 w-4" />
          {intl.formatMessage({ id: 'register.register' })}
        </Button>

        <Button type="button" variant="link" className="w-full" onClick={onBack} disabled={loading}>
          {intl.formatMessage({ id: 'register.back' })}
        </Button>
      </form>
    </div>
  );
}
