import React, { useRef } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Users, Loader2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
  LazyLoadSelect,
} from '@/src/components';

export interface PlayersBulkGroupsDialogViewProps {
  isOpen: boolean;
  type: 'add' | 'remove';
  selectedCount: number;
  selectedGroupIds: string[];
  groupIdsError?: string;
  loading: boolean;
  loadGroupsPage: (args: { offset: number; search?: string }) => Promise<{
    items: Array<{ value: string; label: string }>;
    hasMore: boolean;
  }>;
  loadGroupOne: (id: string) => Promise<{ value: string; label: string }>;
  handlers: {
    onClose: () => void;
    onGroupIdsChange: (ids: string[]) => void;
    onConfirm: () => void | Promise<void>;
  };
}
export function PlayersBulkGroupsDialogView(props: PlayersBulkGroupsDialogViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const title =
    props.type === 'add'
      ? t('players.bulkActions.dialog.addTitle')
      : t('players.bulkActions.dialog.removeTitle');

  const description =
    props.type === 'add'
      ? intl.formatMessage(
          { id: 'players.bulkActions.dialog.addDescription' },
          { count: props.selectedCount }
        )
      : intl.formatMessage(
          { id: 'players.bulkActions.dialog.removeDescription' },
          { count: props.selectedCount }
        );

  return (
    <Dialog
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.handlers.onClose();
        }
      }}
    >
      <DialogContent ref={dialogContentRef} className="sm:max-w-[500px]">
        <DialogHeader showCloseButton={true}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner shrink-0">
              <Users size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <Field>
            <FieldLabel>
              {t('players.bulkActions.dialog.selectGroups')}{' '}
              <span className="text-destructive">*</span>
            </FieldLabel>
            <FieldContent>
              <LazyLoadSelect
                mode="multiple"
                value={props.selectedGroupIds}
                onChange={props.handlers.onGroupIdsChange}
                placeholder={t('players.bulkActions.dialog.selectGroups')}
                maxTagCount="responsive"
                style={{ width: '100%' }}
                loadPage={props.loadGroupsPage}
                loadOne={props.loadGroupOne}
                status={props.groupIdsError ? 'error' : undefined}
              />
              {props.groupIdsError && <FieldError>{props.groupIdsError}</FieldError>}
            </FieldContent>
          </Field>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={props.handlers.onClose}
            disabled={props.loading}
          >
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={props.handlers.onConfirm}
            disabled={props.loading}
          >
            {props.loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('common.loading')}
              </>
            ) : props.type === 'add' ? (
              t('players.bulkActions.dialog.addButton')
            ) : (
              t('players.bulkActions.dialog.removeButton')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
