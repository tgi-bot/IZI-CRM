import React from 'react';
import type { ReactNode } from 'react';
import { useOtpTimer } from './hooks/useOtpTimer';
import { useOtpForm } from './hooks/useOtpForm';
import { OtpView } from './views/OtpView';

export function LoginOtp(): ReactNode {
  const { timer, setTimer } = useOtpTimer();
  const form = useOtpForm(setTimer);

  return (
    <OtpView
      otpCode={form.otpCode}
      timer={timer}
      loading={form.loading}
      onOtpChange={form.setOtpCode}
      onOtpComplete={(code) => {
        void form.onSubmit(code);
      }}
      onResend={timer > 0 ? undefined : form.onResend}
      onBack={form.onBack}
    />
  );
}
