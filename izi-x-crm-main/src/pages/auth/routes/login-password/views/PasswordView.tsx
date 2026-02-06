import React from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Lock, Key } from 'lucide-react';
import { useIntl } from 'react-intl';
import { useTheme } from '@/src/core';
import { Button, PasswordInput } from '@/src/components';
import { Field, FieldContent, FieldError, FieldLabel } from '@/src/components';

export interface PasswordViewProps {
  password: string;
  passwordError: string | null;
  loading: boolean;
  onPasswordChange: (password: string) => void;
  onSubmit: (e: FormEvent) => void;
  onGetOtp: () => void;
  onBack: () => void;
}
export function PasswordView({
  password,
  passwordError,
  loading,
  onPasswordChange,
  onSubmit,
  onGetOtp,
  onBack,
}: PasswordViewProps): ReactNode {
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
          {intl.formatMessage({ id: 'password.title' })}
        </h1>
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'password.subtitle' })}
        </h2>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field>
          <FieldLabel htmlFor="password">
            {intl.formatMessage({ id: 'password.password' })}
          </FieldLabel>
          <FieldContent>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              isInvalid={!!passwordError}
              placeholder="••••••••"
              required
              autoFocus
              autoComplete="current-password"
              prefix={<Key className="h-4 w-4" />}
            />
            {passwordError && <FieldError>{passwordError}</FieldError>}
          </FieldContent>
        </Field>

        <Button type="submit" variant="brand" size="lg" className="w-full" loading={loading}>
          <Lock className="h-4 w-4" />
          {intl.formatMessage({ id: 'password.signIn' })}
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={onGetOtp}
          disabled={loading}
        >
          {intl.formatMessage({ id: 'password.getOtp' })}
        </Button>

        <Button type="button" variant="link" className="w-full" onClick={onBack} disabled={loading}>
          {intl.formatMessage({ id: 'password.back' })}
        </Button>
      </form>
    </div>
  );
}
