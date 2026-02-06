import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { useTheme } from '@/src/core';
import { Button } from '@/src/components';
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/src/components';

export interface OtpViewProps {
  otpCode: string;
  timer: number;
  loading: boolean;
  onOtpChange: (code: string) => void;
  onOtpComplete: (code: string) => void;
  onResend: () => void;
  onBack: () => void;
}
export function OtpView({
  otpCode,
  timer,
  loading,
  onOtpChange,
  onOtpComplete,
  onResend,
  onBack,
}: OtpViewProps): ReactNode {
  const intl = useIntl();
  const { isLightTheme } = useTheme();

  const formatTimer = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1
          className={`text-xs font-black uppercase tracking-[0.3em] ${
            isLightTheme ? 'text-slate-600' : 'text-slate-500'
          }`}
        >
          {intl.formatMessage({ id: 'otp.title' })}
        </h1>
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'otp.subtitle' })}
        </h2>
        <p className="text-base text-foreground/80">
          {intl.formatMessage({ id: 'otp.description' })}
        </p>
      </div>

      <div className="flex justify-center">
        <InputOTP
          maxLength={6}
          value={otpCode}
          onChange={onOtpChange}
          onComplete={onOtpComplete}
          disabled={loading}
        >
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
      </div>

      <div className="space-y-3">
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={onResend}
          disabled={loading || timer > 0}
        >
          {timer > 0
            ? intl.formatMessage({ id: 'otp.resendWithTimer' }, { timer: formatTimer(timer) })
            : intl.formatMessage({ id: 'otp.resend' })}
        </Button>

        <Button type="button" variant="link" className="w-full" onClick={onBack} disabled={loading}>
          {intl.formatMessage({ id: 'otp.back' })}
        </Button>
      </div>
    </div>
  );
}
