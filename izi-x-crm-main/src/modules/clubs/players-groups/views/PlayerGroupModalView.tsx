import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { UsersRound } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/src/components';
import type { PlayerGroupFormState } from '../hooks/usePlayerGroupModal';
import type { PlayerGroupFormValidationErrors } from '../utils/validatePlayerGroupForm';
import { MessageKey } from '@/src/generated/messages';

const { TextArea } = Input;

export interface PlayerGroupModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  isSaving: boolean;
  values: Omit<PlayerGroupFormState, 'errors'>;
  errors: PlayerGroupFormValidationErrors;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof PlayerGroupFormState>(
      key: K
    ) => (value: PlayerGroupFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: PlayerGroupFormValidationErrors };
  mode: 'create' | 'edit' | 'view';
}
export function PlayerGroupModalView(props: PlayerGroupModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleSave = () => {
    if (props.readOnly) return;

    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  const title =
    props.mode === 'create'
      ? t('playersGroups.modal.createTitle')
      : props.mode === 'edit'
        ? t('playersGroups.modal.editTitle')
        : t('playersGroups.modal.viewTitle');

  const description =
    props.mode === 'create'
      ? t('playersGroups.modal.createDescription')
      : props.mode === 'edit'
        ? t('playersGroups.modal.editDescription')
        : t('playersGroups.modal.viewDescription');

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0">
              <UsersRound size={24} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">
                  {t('playersGroups.modal.fields.name')} <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="name"
                  value={props.values.name}
                  onChange={(e) => props.handlers.setField('name')(e.target.value)}
                  placeholder={t('playersGroups.modal.fields.namePlaceholder')}
                  disabled={props.readOnly}
                  status={props.errors.name ? 'error' : undefined}
                />
                {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="description">
                  {t('playersGroups.modal.fields.description')}
                </FieldLabel>
                <TextArea
                  id="description"
                  value={props.values.description}
                  onChange={(e) => props.handlers.setField('description')(e.target.value)}
                  placeholder={t('playersGroups.modal.fields.descriptionPlaceholder')}
                  disabled={props.readOnly}
                  rows={3}
                  className="resize-none"
                />
              </Field>
            </FieldGroup>
          </FieldSet>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={props.handlers.onClose}>
            {t('actions.cancel')}
          </Button>

          {!props.readOnly && (
            <Button
              type="button"
              variant="brand"
              onClick={handleSave}
              disabled={props.isSaving}
              loading={props.isSaving}
            >
              {t('playersGroups.modal.actions.save')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
