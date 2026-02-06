import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Monitor } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';

const SUPPORTED_WINDOWS_VERSIONS = [
  'Windows 10 Pro (x64)',
  'Windows 10 Enterprise (x64)',
  'Windows 11 Pro (x64)',
  'Windows 11 Enterprise (x64)',
] as const;

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  downloadUrl: string | null;
  rootToken: string | null;
  expiresInMs: number | null;
  isRootTokenLoading: boolean;
  onGenerateRootToken: () => void | Promise<void>;
  onRegenerateRootToken: () => void | Promise<void>;
};

export function AddDeviceModalView({
  isOpen,
  onClose,
  downloadUrl,
  rootToken,
  expiresInMs,
  isRootTokenLoading,
  onGenerateRootToken,
  onRegenerateRootToken,
}: Props): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const tokenText = rootToken ?? '';
  const hasToken = Boolean(rootToken);
  const countdown = expiresInMs !== null ? formatCountdown(expiresInMs) : null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Monitor size={24} />
            </div>
            <div>
              <DialogTitle>{t('devices.addModal.title')}</DialogTitle>
              <DialogDescription>{t('devices.addModal.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-auto flex flex-col">
          <div className="px-6 pb-4 space-y-4">
            <div className="rounded-lg border p-4 space-y-2">
              <div className="font-medium">{t('devices.addModal.step1')}</div>
              <Button asChild variant="brand" className="w-full sm:w-auto">
                <a href={downloadUrl ?? undefined} download>
                  {t('devices.addModal.downloadButton')}
                </a>
              </Button>
            </div>

            <div className="rounded-lg border p-4 space-y-2">
              <div className="font-medium">{t('devices.addModal.step2')}</div>
              <div className="text-sm text-muted-foreground">
                {t('devices.addModal.supportedVersions')}
              </div>
              <ul className="text-sm text-muted-foreground list-disc pl-5">
                {SUPPORTED_WINDOWS_VERSIONS.map((version) => (
                  <li key={version}>{version}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border p-4 space-y-3">
              <div className="font-medium">{t('devices.addModal.step3')}</div>
              <div className="text-sm text-muted-foreground">
                {t('devices.addModal.step3Description1')}
              </div>
              <div className="text-sm text-muted-foreground">
                {t('devices.addModal.step3Description2')}
              </div>

              {!hasToken ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="brand"
                    onClick={onGenerateRootToken}
                    loading={isRootTokenLoading}
                  >
                    {t('devices.addModal.generateCode')}
                  </Button>
                  <div className="text-sm text-muted-foreground self-center">
                    {t('devices.addModal.codeValidFor')}
                  </div>
                </div>
              ) : (
                <>
                  <div className="rounded-md bg-muted/40 p-3 font-mono text-2xl tracking-widest text-center">
                    {tokenText || '—'}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm text-muted-foreground">
                      {t('devices.addModal.validFor', { time: countdown ?? '—' })}
                    </div>
                    <Button
                      variant="brand"
                      onClick={onRegenerateRootToken}
                      loading={isRootTokenLoading}
                    >
                      {t('devices.addModal.regenerateCode')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('devices.addModal.close')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
