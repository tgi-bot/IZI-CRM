import * as React from 'react';
import type { ReactNode } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import type { ButtonProps } from '@/src/components';

export interface ConfirmModalApi {
  open: () => void;
  close: () => void;
  isOpen: boolean;
  loading: boolean;
}

export interface ConfirmModalProps {
  children: (api: ConfirmModalApi) => ReactNode;

  title?: ReactNode;
  description?: ReactNode;
  confirmText?: ReactNode;
  cancelText?: ReactNode;
  confirmVariant?: ButtonProps['variant'];
  mode?: 'delete' | 'confirm';

  onConfirm: () => Promise<unknown> | unknown;
}

export function ConfirmModal(props: ConfirmModalProps): React.JSX.Element {
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const close = () => setIsOpen(false);
  const open = () => setIsOpen(true);

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await props.onConfirm();
      close();
    } catch {
      // Keep modal open; error handling is expected to be done by caller/Apollo links.
    } finally {
      setLoading(false);
    }
  };

  const api: ConfirmModalApi = {
    open,
    close,
    isOpen,
    loading,
  };

  return (
    <>
      {props.children(api)}
      <ConfirmDialog
        isOpen={api.isOpen}
        onClose={api.close}
        onConfirm={submit}
        title={props.title}
        description={props.description}
        confirmText={props.confirmText}
        cancelText={props.cancelText}
        confirmVariant={props.confirmVariant}
        mode={props.mode}
        isLoading={api.loading}
      />
    </>
  );
}
