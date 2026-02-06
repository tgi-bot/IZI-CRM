import React, { useCallback, useEffect, useState } from 'react';
import type { FC, FormEvent } from 'react';
import { useCurrentUserProfile as useUser } from '@/src/core';
import { useMutation } from '@apollo/client/react';
import { UpdateUserProfileDocument } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, validatePassword } from '@/src/components';
import { useSnackbar } from '@/src/components';
import { UserModalView } from './views/UserModalView';

export interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FormState {
  name: string;
  password: string;
  passwordError: string | null;
}

export const UserModal: FC<UserModalProps> = ({ isOpen, onClose }) => {
  const snackbar = useSnackbar();
  const user = useUser();
  const intl = useIntl();

  const [updateUserProfileMutation, { loading }] = useMutation(UpdateUserProfileDocument);

  // Recompute on every render is fine; we only apply it on open.
  const initialState: FormState = {
    name: user.name ?? '',
    password: '',
    passwordError: null,
  };

  const [form, setForm] = useState<FormState>(initialState);

  useEffect(() => {
    if (!isOpen) return;
    setForm(initialState);
  }, [isOpen, user.name]);

  const handleSave = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (loading) return;

      const input: { name?: string; password?: string } = {};

      if (form.name.trim() !== (user.name || '')) {
        input.name = form.name.trim();
      }

      if (form.password.trim()) {
        const trimmedPassword = form.password.trim();

        if (!validatePassword(trimmedPassword)) {
          if (trimmedPassword.length < MIN_PASSWORD_LENGTH) {
            setForm((prev) => ({
              ...prev,
              passwordError: intl.formatMessage({ id: 'profileEdit.password.errors.minLength' }),
            }));
          } else if (trimmedPassword.length > MAX_PASSWORD_LENGTH) {
            setForm((prev) => ({
              ...prev,
              passwordError: intl.formatMessage({ id: 'profileEdit.password.errors.maxLength' }),
            }));
          } else {
            setForm((prev) => ({
              ...prev,
              passwordError: intl.formatMessage({ id: 'profileEdit.password.errors.required' }),
            }));
          }

          return;
        }

        input.password = trimmedPassword;
      }

      if (Object.keys(input).length === 0) {
        onClose();

        return;
      }

      await updateUserProfileMutation({ variables: { input } });
      snackbar.success(intl.formatMessage({ id: 'profileEdit.update.success' }));
      setForm((prev) => ({ ...prev, password: '' }));
      onClose();
    },
    [user, form, updateUserProfileMutation, onClose, loading, intl]
  );

  const handleCancel = () => {
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !loading) onClose();
  };

  const handlePasswordChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      password: value,
      passwordError: prev.passwordError ? null : prev.passwordError,
    }));
  };

  return (
    <UserModalView
      userEmail={user.email || ''}
      name={form.name}
      password={form.password}
      passwordError={form.passwordError}
      loading={loading}
      onNameChange={(value) => setForm((prev) => ({ ...prev, name: value }))}
      onPasswordChange={handlePasswordChange}
      onSave={handleSave}
      onCancel={handleCancel}
      onOpenChange={handleOpenChange}
      isOpen={isOpen}
    />
  );
};
