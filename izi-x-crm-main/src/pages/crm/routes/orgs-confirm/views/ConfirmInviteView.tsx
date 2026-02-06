import React from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useIntl } from 'react-intl';
import { useTheme } from '@/src/core';
import { Button } from '@/src/components';

export interface ConfirmInviteViewProps {
  orgName: string;
  loading: boolean;
  onAccept: () => void | Promise<void>;
  onDecline: () => void;
}

export function ConfirmInviteView({
  orgName,
  loading,
  onAccept,
  onDecline,
}: ConfirmInviteViewProps): ReactNode {
  const intl = useIntl();
  const { isLightTheme } = useTheme();

  const orgNameFallback = intl.formatMessage({ id: 'confirm.orgNameFallback' });
  const orgNameText = orgName || orgNameFallback;

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1
          className={`text-xs font-black uppercase tracking-[0.3em] ${
            isLightTheme ? 'text-slate-600' : 'text-slate-500'
          }`}
        >
          {intl.formatMessage({ id: 'confirm.title' })}
        </h1>
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'confirm.subtitle' }, { orgName: orgNameText })}
        </h2>
        <p className="text-sm text-muted-foreground mt-4">
          {intl.formatMessage({ id: 'confirm.description' }, { orgName: orgNameText })}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          variant="brand"
          size="lg"
          className="w-full"
          loading={loading}
          disabled={loading}
          onClick={() => {
            void onAccept();
          }}
        >
          <CheckCircle2 className="h-4 w-4" />
          {loading
            ? intl.formatMessage({ id: 'confirm.accepting' })
            : intl.formatMessage({ id: 'confirm.accept' })}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={loading}
          onClick={onDecline}
        >
          <XCircle className="h-4 w-4" />
          {intl.formatMessage({ id: 'confirm.decline' })}
        </Button>
      </div>
    </div>
  );
}
