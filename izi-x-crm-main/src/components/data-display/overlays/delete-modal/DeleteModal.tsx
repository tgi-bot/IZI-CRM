import * as React from 'react';
import type { ReactNode } from 'react';
import { useSnackbar } from '@/src/components';
import { ConfirmDialog } from './ConfirmDialog';
import { useIntl } from 'react-intl';

export interface DeleteModalApi<TItem> {
  open: (item: TItem) => void;
  close: () => void;
  isOpen: boolean;
  deletingItem: TItem | null;
  loading: boolean;
}

type NodeOrFactory<TItem> = ReactNode | ((item: TItem | null) => ReactNode);

export interface DeleteModalProps<TItem> {
  children: (api: DeleteModalApi<TItem>) => ReactNode;

  title?: NodeOrFactory<TItem>;
  description?: NodeOrFactory<TItem>;
  confirmText?: ReactNode;
  cancelText?: ReactNode;

  onSubmit: (item: TItem) => Promise<unknown>;
}

function resolveNode<TItem>(
  value: NodeOrFactory<TItem> | undefined,
  item: TItem | null
): ReactNode {
  if (typeof value === 'function') {
    return value(item);
  }

  return value;
}

export function DeleteModal<TItem>(props: DeleteModalProps<TItem>): React.JSX.Element {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const [isOpen, setIsOpen] = React.useState(false);
  const [item, setItem] = React.useState<TItem | null>(null);
  const [loading, setLoading] = React.useState(false);

  const close = () => {
    setIsOpen(false);
    setItem(null);
  };

  const open = (nextItem: TItem) => {
    setItem(nextItem);
    setIsOpen(true);
  };

  const submit = async () => {
    if (!isOpen || loading) return;
    if (item === null) return;

    setLoading(true);
    try {
      await props.onSubmit(item);

      snackbar.success(intl.formatMessage({ id: 'common.deletedSuccessfully' }));

      close();
    } catch {
      // Keep modal open; error handling is expected to be done by caller/Apollo links.
    } finally {
      setLoading(false);
    }
  };

  const api: DeleteModalApi<TItem> = {
    open,
    close,
    isOpen,
    deletingItem: item,
    loading,
  };

  return (
    <>
      {props.children(api)}

      <ConfirmDialog
        isOpen={api.isOpen}
        onClose={api.close}
        onConfirm={submit}
        title={resolveNode<TItem>(props.title, item)}
        description={resolveNode<TItem>(props.description, item)}
        confirmText={props.confirmText}
        cancelText={props.cancelText}
        isLoading={api.loading}
      />
    </>
  );
}
