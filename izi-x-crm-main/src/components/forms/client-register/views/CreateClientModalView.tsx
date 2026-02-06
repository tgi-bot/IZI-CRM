import * as React from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Input } from 'antd';
import { Loader2, UserPlus } from 'lucide-react';
import { useIntl } from 'react-intl';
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
  PlayerGroupsSelect,
  PhoneInput,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import type { CreateClientFormState } from '../types';

const { TextArea } = Input;

export interface CreateClientModalViewProps {
  isOpen: boolean;
  clubId?: string;
  organizationId?: string;
  values: Omit<CreateClientFormState, 'errors'>;
  errors: CreateClientFormState['errors'];
  isSubmitting: boolean;
  canPickGroups: boolean;
  handlers: {
    onClose: () => void;
    onSubmit: (e: FormEvent) => void | Promise<void>;
    onSave: () => void;
    setField: <K extends keyof CreateClientFormState>(
      key: K
    ) => (value: CreateClientFormState[K]) => void;
  };
}

export function CreateClientModalView(props: CreateClientModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <Dialog open={props.isOpen} onOpenChange={(open) => !open && props.handlers.onClose()}>
      <DialogContent className="sm:max-w-[500px] p-0 max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <UserPlus size={24} />
            </div>
            <div>
              <DialogTitle>{t('clientRegister.createClient.title')}</DialogTitle>
              <DialogDescription>{t('clientRegister.createClient.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-4 overflow-y-auto flex-1">
          <form onSubmit={props.handlers.onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>{t('clientRegister.createClient.fields.firstName')} *</FieldLabel>
                <FieldContent>
                  <Input
                    value={props.values.firstName}
                    onChange={(e) => props.handlers.setField('firstName')(e.target.value)}
                    placeholder={t('clientRegister.createClient.fields.firstNamePlaceholder')}
                    required
                    autoFocus
                    status={props.errors.firstName ? 'error' : undefined}
                  />
                  {props.errors.firstName && <FieldError>{props.errors.firstName}</FieldError>}
                </FieldContent>
              </Field>
              <Field>
                <FieldLabel>{t('clientRegister.createClient.fields.lastName')}</FieldLabel>
                <FieldContent>
                  <Input
                    value={props.values.lastName}
                    onChange={(e) => props.handlers.setField('lastName')(e.target.value)}
                    placeholder={t('clientRegister.createClient.fields.lastNamePlaceholder')}
                  />
                </FieldContent>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>{t('clientRegister.createClient.fields.phone')} *</FieldLabel>
                <FieldContent>
                  <PhoneInput
                    value={props.values.phone}
                    onChange={props.handlers.setField('phone')}
                    placeholder={t('clientRegister.createClient.fields.phonePlaceholder')}
                    required
                    isInvalid={!!props.errors.phone}
                  />
                  {props.errors.phone && <FieldError>{props.errors.phone}</FieldError>}
                </FieldContent>
              </Field>
              <Field>
                <FieldLabel>{t('clientRegister.createClient.fields.email')}</FieldLabel>
                <FieldContent>
                  <Input
                    type="email"
                    value={props.values.email}
                    onChange={(e) => props.handlers.setField('email')(e.target.value)}
                    placeholder={t('clientRegister.createClient.fields.emailPlaceholder')}
                    status={props.errors.email ? 'error' : undefined}
                  />
                  {props.errors.email && <FieldError>{props.errors.email}</FieldError>}
                </FieldContent>
              </Field>
            </div>

            {props.canPickGroups && (
              <Field>
                <FieldLabel>{t('clientRegister.createClient.fields.groups')}</FieldLabel>
                <FieldContent>
                  <PlayerGroupsSelect
                    mode="multiple"
                    value={props.values.groupIds || []}
                    onChange={(ids) => props.handlers.setField('groupIds')(ids)}
                    placeholder={t('clientRegister.createClient.fields.groupsPlaceholder')}
                    maxTagCount="responsive"
                    style={{ width: '100%' }}
                    allowClear
                    clubId={props.clubId}
                    organizationId={props.organizationId}
                    enabled={props.isOpen}
                  />
                </FieldContent>
              </Field>
            )}

            <Field>
              <FieldLabel>{t('clientRegister.createClient.fields.note')}</FieldLabel>
              <FieldContent>
                <TextArea
                  value={props.values.note}
                  onChange={(e) => props.handlers.setField('note')(e.target.value)}
                  placeholder={t('clientRegister.createClient.fields.notePlaceholder')}
                  className="resize-none"
                  rows={3}
                />
              </FieldContent>
            </Field>
          </form>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={props.handlers.onClose}
              disabled={props.isSubmitting}
            >
              {t('clientRegister.createClient.buttons.cancel')}
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={props.handlers.onSave}
              disabled={props.isSubmitting}
            >
              {props.isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('clientRegister.createClient.buttons.create')
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
