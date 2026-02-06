import { useState } from 'react';
import type { FormEvent } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import { SignUpDocument, SendEmailOtpDocument } from '@graphql/generated/graphql';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, validatePassword } from '@/src/components';
import { useAppRouter } from '@/src/core';
import { useRegionalConfig } from '@/src/core';
import { useAuth } from '@/src/core';

export function useRegisterForm() {
  const intl = useIntl();
  const router = useAppRouter();
  const [signUpMutation, { loading: signUpLoading }] = useMutation(SignUpDocument);
  const [sendOtpMutation, { loading: sendOtpLoading }] = useMutation(SendEmailOtpDocument);
  const { email } = useAuth();
  const { countryCode } = useRegionalConfig();

  if (!email) {
    throw new Error(
      'useRegisterForm: email is required but missing. This route must be wrapped with <EmailGuard />.'
    );
  }

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    setNameError(null);
    setPasswordError(null);

    if (!name.trim()) {
      setNameError(intl.formatMessage({ id: 'errors.nameRequired' }));

      return;
    }

    if (!validatePassword(password)) {
      if (password.trim().length < MIN_PASSWORD_LENGTH) {
        setPasswordError(intl.formatMessage({ id: 'errors.passwordMinLength' }));
      } else if (password.trim().length > MAX_PASSWORD_LENGTH) {
        setPasswordError(intl.formatMessage({ id: 'errors.passwordMaxLength' }));
      } else {
        setPasswordError(intl.formatMessage({ id: 'errors.passwordRequired' }));
      }

      return;
    }

    const signUpResult = await signUpMutation({
      variables: {
        email,
        name: name.trim(),
        password: password.trim(),
      },
    });

    if (!signUpResult.data?.signUp?.success) {
      return;
    }

    await sendOtpMutation({ variables: { email, countryCode } });
    router.navigate.auth.otp();
  };

  const onNameChange = (value: string): void => {
    setName(value);
    setNameError(null);
  };

  const onPasswordChange = (value: string): void => {
    setPassword(value);
    setPasswordError(null);
  };

  const onBack = (): void => {
    router.navigate.auth.base();
  };

  return {
    name,
    password,
    nameError,
    passwordError,
    loading: signUpLoading || sendOtpLoading,
    onNameChange,
    onPasswordChange,
    onSubmit,
    onBack,
  };
}
