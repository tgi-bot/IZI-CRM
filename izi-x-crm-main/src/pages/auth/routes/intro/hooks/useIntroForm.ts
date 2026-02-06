import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import { CheckEmailDocument, SendEmailOtpDocument } from '@graphql/generated/graphql';
import { isValidEmail } from '@/src/components';
import { useAppRouter } from '@/src/core';
import { useRegionalConfig } from '@/src/core';
import { useAuth } from '@/src/core';

export function useIntroForm() {
  const intl = useIntl();
  const router = useAppRouter();
  const [checkEmailMutation, { loading: checkEmailLoading }] = useMutation(CheckEmailDocument);
  const [sendEmailOtpMutation, { loading: sendOtpLoading }] = useMutation(SendEmailOtpDocument);
  const auth = useAuth();
  const { countries, countryCode, setCountryCode } = useRegionalConfig();

  const countryOptions = useMemo(() => {
    const availableCountries = countries?.items ?? [];

    return availableCountries.map((country) => ({
      value: country.code,
      label: country.names.global,
    }));
  }, [countries?.items]);

  const [email, setEmail] = useState(auth.email);
  const [emailError, setEmailError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    setEmailError(null);

    if (!email.trim()) {
      setEmailError(intl.formatMessage({ id: 'errors.emailRequired' }));

      return;
    }

    if (!isValidEmail(email)) {
      setEmailError(intl.formatMessage({ id: 'errors.emailInvalid' }));

      return;
    }

    auth.setEmail(email.trim());

    const result = await checkEmailMutation({ variables: { email: email.trim() } });

    if (!result.data?.checkEmail) {
      return;
    }

    const { exists, passwordAuthAllowed } = result.data.checkEmail;

    if (!exists) {
      router.navigate.auth.register();
    } else if (passwordAuthAllowed) {
      router.navigate.auth.password();
    } else {
      await sendEmailOtpMutation({ variables: { email: email.trim(), countryCode } });
      router.navigate.auth.otp();
    }
  };

  const onEmailChange = (value: string): void => {
    setEmail(value);
    setEmailError(null);
  };

  const onCountryChange = (value: string): void => {
    setCountryCode(value);
  };

  return {
    email,
    countryCode,
    emailError,
    countryOptions,
    loading: checkEmailLoading || sendOtpLoading,
    onEmailChange,
    onCountryChange,
    onSubmit,
  };
}
