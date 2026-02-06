import React from 'react';
import { Shield, ShieldOff } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { ConfirmDialog } from '@/src/components';
import type { DiskProtectionConfirmState } from '../hooks/useToggleDiskProtection';

export interface ToggleDiskProtectionConfirmDialogProps {
  confirm: DiskProtectionConfirmState;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  t: (id: MessageKey) => string;
}

export function ToggleDiskProtectionConfirmDialog(
  props: ToggleDiskProtectionConfirmDialogProps
): React.JSX.Element | null {
  if (!props.confirm) return null;

  return (
    <ConfirmDialog
      title={
        props.confirm.type === 'on'
          ? props.t('controlCenter.devices.commands.confirmDiskProtectionOn.title')
          : props.t('controlCenter.devices.commands.confirmDiskProtectionOff.title')
      }
      description={
        props.confirm.type === 'on'
          ? props.t('controlCenter.devices.commands.confirmDiskProtectionOn.description')
          : props.t('controlCenter.devices.commands.confirmDiskProtectionOff.description')
      }
      isOpen
      onClose={props.onClose}
      onConfirm={props.onConfirm}
      isLoading={props.isLoading}
      confirmVariant="brand"
      icon={props.confirm.type === 'on' ? Shield : ShieldOff}
      mode="confirm"
    />
  );
}
