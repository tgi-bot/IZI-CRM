import React from 'react';
import type { FC, FormEvent } from 'react';
import { User as UserIcon, Mail, Lock, Save } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Field,
  FieldLabel,
  FieldError,
} from '@/src/components';
import { Input } from 'antd';
import { useIntl } from 'react-intl';

export interface UserModalViewProps {
  userEmail: string;
  name: string;
  password: string;
  passwordError: string | null;
  loading: boolean;
  onNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSave: (e: FormEvent) => void;
  onCancel: () => void;
  onOpenChange: (open: boolean) => void;
  isOpen: boolean;
}
export const UserModalView: FC<UserModalViewProps> = ({
  userEmail,
  name,
  password,
  passwordError,
  loading,
  onNameChange,
  onPasswordChange,
  onSave,
  onCancel,
  onOpenChange,
  isOpen,
}) => {
  const intl = useIntl();

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <UserIcon size={24} />
            </div>
            <div>
              <DialogTitle>{intl.formatMessage({ id: 'profileEdit.title' })}</DialogTitle>
              <DialogDescription>
                {intl.formatMessage({ id: 'profileEdit.subtitle' })}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={onSave} className="space-y-6">
          <Field>
            <FieldLabel htmlFor="profile-email">
              {intl.formatMessage({ id: 'profileEdit.email.label' })}
            </FieldLabel>
            <div className="relative group opacity-60">
              <Input
                id="profile-email"
                type="email"
                value={userEmail}
                disabled
                prefix={<Mail size={18} />}
                className="cursor-not-allowed"
              />
            </div>
          </Field>

          <Field>
            <FieldLabel htmlFor="profile-name">
              {intl.formatMessage({ id: 'profileEdit.name.label' })}
            </FieldLabel>
            <Input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              prefix={<UserIcon size={18} />}
              placeholder={intl.formatMessage({ id: 'profileEdit.name.placeholder' })}
              required
              disabled={loading}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="profile-password">
              {intl.formatMessage({ id: 'profileEdit.password.label' })}
            </FieldLabel>
            <Input
              id="profile-password"
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              prefix={<Lock size={18} />}
              placeholder={intl.formatMessage({ id: 'profileEdit.password.placeholder' })}
              disabled={loading}
              status={passwordError ? 'error' : undefined}
            />
            {passwordError && <FieldError>{passwordError}</FieldError>}
          </Field>

          <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={loading}
              className="flex-1"
            >
              {intl.formatMessage({ id: 'actions.cancel' })}
            </Button>
            <Button
              type="submit"
              variant="brand"
              disabled={loading}
              loading={loading}
              className="flex-1"
            >
              <Save size={20} /> {intl.formatMessage({ id: 'profileEdit.save' })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
