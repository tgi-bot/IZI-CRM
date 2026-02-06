import { useState, useEffect, useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { VerifyEmailOtpDocument, SendEmailOtpDocument } from '@graphql/generated/graphql';
import { useSearchParams } from 'react-router-dom';
import { useAppRouter } from '@/src/core';
import { useAuth } from '@/src/core';
import { useRegionalConfig } from '@/src/core';
import { useCleanSearchParamsEffect } from '@/src/hooks';

function parseOtpCode(value: string | null): string {
  return value && value.length === 6 && /^\d+$/.test(value) ? value : '';
}

export function useOtpForm(resetTimer: (seconds: number) => void) {
  const router = useAppRouter();
  const auth = useAuth();
  const { login } = auth;
  const [verifyMutation, { loading: verifyLoading }] = useMutation(VerifyEmailOtpDocument);
  const [sendOtpMutation, { loading: sendOtpLoading }] = useMutation(SendEmailOtpDocument);
  const email = auth.email;
  const { countryCode } = useRegionalConfig();
  const [searchParams] = useSearchParams();
  const [otpCode, setOtpCode] = useState('');

  const onSubmit = useCallback(
    async (code: string): Promise<void> => {
      const result = await verifyMutation({
        variables: { email, code, countryCode },
      });

      const token = result.data?.verifyEmailOtp?.accessToken;

      if (token && result.data.verifyEmailOtp.user) {
        await login(token);
        router.navigate.crmOrgs({ replace: true });
      }
    },
    [email, countryCode, verifyMutation, login, router]
  );

  // Auto-submit when otpCode is provided in URL (first render). Next render won't have it.
  useEffect(() => {
    const otpCodeFromUrl = parseOtpCode(searchParams.get('otpCode'));

    if (!otpCodeFromUrl) return;

    setOtpCode(otpCodeFromUrl);
    void onSubmit(otpCodeFromUrl);
  }, [onSubmit, searchParams]);

  // This will delete otpCode from URL after first render, so we won't re-submit on the next render.
  useCleanSearchParamsEffect(['otpCode']);

  const onResend = async (): Promise<void> => {
    // Clear OTP code before resending
    setOtpCode('');

    const result = await sendOtpMutation({ variables: { email, countryCode } });
    const retrySeconds = result.data?.sendEmailOtp?.retryAfterSeconds;

    if (retrySeconds) {
      resetTimer(retrySeconds);
    }
  };

  const onBack = (): void => {
    router.navigate.auth.base();
  };

  return {
    otpCode,
    setOtpCode,
    loading: verifyLoading || sendOtpLoading,
    onSubmit,
    onResend,
    onBack,
  };
}
