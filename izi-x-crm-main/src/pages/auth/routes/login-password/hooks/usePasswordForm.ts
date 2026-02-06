import { useState } from 'react';
import type { FormEvent } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import { LoginWithEmailPasswordDocument, SendEmailOtpDocument } from '@graphql/generated/graphql';
import { useAppRouter } from '@/src/core';
import { useAuth } from '@/src/core';
import { useRegionalConfig } from '@/src/core';

export function usePasswordForm() {
  const intl = useIntl();
  const router = useAppRouter();
  const [loginMutation, { loading: loginLoading }] = useMutation(LoginWithEmailPasswordDocument);
  const [sendOtpMutation, { loading: sendOtpLoading }] = useMutation(SendEmailOtpDocument);
  const { email, login } = useAuth();
  const { countryCode } = useRegionalConfig();

  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const loading = loginLoading || sendOtpLoading;

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    setPasswordError(null);

    if (!password.trim()) {
      setPasswordError(intl.formatMessage({ id: 'errors.passwordRequired' }));

      return;
    }

    const result = await loginMutation({
      variables: {
        email,
        password: password.trim(),
        countryCode,
      },
    });

    const token = result.data?.loginWithEmailPassword?.accessToken;

    if (token && result.data.loginWithEmailPassword.user) {
      await login(token);
      router.navigate.crmOrgs({ replace: true });
    }
  };

  const onGetOtp = async (): Promise<void> => {
    await sendOtpMutation({ variables: { email, countryCode } });
    router.navigate.auth.otp();
  };

  const onPasswordChange = (value: string): void => {
    setPassword(value);
    setPasswordError(null);
  };

  const onBack = (): void => {
    router.navigate.auth.base();
  };

  return {
    password,
    passwordError,
    loading,
    onPasswordChange,
    onSubmit,
    onGetOtp,
    onBack,
  };
}
