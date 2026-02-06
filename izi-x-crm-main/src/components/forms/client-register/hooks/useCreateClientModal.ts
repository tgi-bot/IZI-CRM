import * as React from 'react';
import type { FormEvent } from 'react';
import { useIntl } from 'react-intl';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { PlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { formatPhoneText, formatPlayerNameText } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useRegisterClubPlayer } from './useRegisterClubPlayer';
import { validateCreateClientForm } from '../utils/validateCreateClientForm';
import { EMPTY_CREATE_CLIENT_FORM, type CreateClientFormState } from '../types';
import type { ClubPlayerRegistrationFieldsFragment } from '@graphql/generated/graphql';

export interface UseCreateClientModalParams {
  isOpen: boolean;
  onClose: () => void;
  onCreateClient?: (data: CreateClientFormState) => Promise<string | void>;
  onSuccess?: (playerId: string, clubPlayer?: ClubPlayerRegistrationFieldsFragment) => void;
  clubId?: string;
  organizationId?: string;
}

export interface CreateClientModalHookResult {
  values: Omit<CreateClientFormState, 'errors'>;
  errors: CreateClientFormState['errors'];
  meta: {
    isSubmitting: boolean;
    organizationId?: string;
    canPickGroups: boolean;
    canRegisterInClub: boolean;
    isOpen: boolean;
  };
  handlers: {
    setField: <K extends keyof CreateClientFormState>(
      key: K
    ) => (value: CreateClientFormState[K]) => void;
    onClose: () => void;
    onSubmit: (e: FormEvent) => Promise<void>;
    onSave: () => void;
  };
}

export function useCreateClientModal(
  props: UseCreateClientModalParams
): CreateClientModalHookResult {
  const {
    isOpen,
    onClose: onCloseProp,
    onCreateClient,
    onSuccess,
    clubId,
    organizationId: organizationIdProp,
  } = props;

  const intl = useIntl();
  const snackbar = useSnackbar();
  const { organizationId: organizationIdFromContext } = useCurrentOrganization();

  const organizationId = organizationIdProp || organizationIdFromContext;

  const registerPlayerHook = clubId ? useRegisterClubPlayer({ clubId }) : null;
  const canRegisterInClub = Boolean(clubId && registerPlayerHook);

  const [form, setForm] = React.useState<CreateClientFormState>(EMPTY_CREATE_CLIENT_FORM);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const committedRef = React.useRef(false);

  React.useEffect(() => {
    if (isOpen) {
      setForm(EMPTY_CREATE_CLIENT_FORM);
      committedRef.current = false;
    }
  }, [isOpen]);

  const validate = React.useCallback(() => {
    const result = validateCreateClientForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  const setField = React.useCallback(
    <K extends keyof CreateClientFormState>(key: K) =>
      (value: CreateClientFormState[K]) => {
        setForm((prev) => ({
          ...prev,
          [key]: value,
          errors:
            key !== 'errors' && key in prev.errors
              ? { ...prev.errors, [key]: undefined }
              : prev.errors,
        }));
      },
    []
  );

  const onSubmit = React.useCallback(
    async (e: FormEvent) => {
      e.preventDefault();

      const validationResult = validate();

      if (!validationResult.ok) return;

      setIsSubmitting(true);

      try {
        let playerId: string | void;

        if (clubId && registerPlayerHook) {
          const result = await registerPlayerHook.registerPlayer({
            phone: form.phone.trim(),
            email: form.email.trim() || undefined,
            name: form.firstName.trim() || undefined,
            surname: form.lastName.trim() || undefined,
            groupIds: form.groupIds.length > 0 ? form.groupIds : undefined,
            notes: form.note.trim() || undefined,
          });

          if (result) {
            playerId = result.playerId;
            const playerData = getFragmentData(PlayerFieldsFragmentDoc, result.player);
            const fullName = formatPlayerNameText(playerData.name, playerData.surname);
            const playerDisplayName =
              fullName || formatPhoneText(playerData.phone) || playerData.email || playerData.id;

            snackbar.success(
              intl.formatMessage(
                { id: 'clientRegister.createClient.success' },
                { name: playerDisplayName }
              )
            );
          }
        } else if (onCreateClient) {
          playerId = await onCreateClient(form);
        } else {
          return;
        }

        if (playerId) {
          onSuccess?.(playerId);
        }

        committedRef.current = true;
        setForm(EMPTY_CREATE_CLIENT_FORM);
        onCloseProp();
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      clubId,
      form,
      intl,
      onCloseProp,
      onCreateClient,
      onSuccess,
      registerPlayerHook,
      snackbar,
      validate,
    ]
  );

  const handleClose = React.useCallback(() => {
    if (committedRef.current) {
      committedRef.current = false;
      onCloseProp();

      return;
    }

    setForm(EMPTY_CREATE_CLIENT_FORM);
    onCloseProp();
  }, [onCloseProp]);

  const onSave = React.useCallback(() => {
    void onSubmit({ preventDefault: () => {} } as FormEvent);
  }, [onSubmit]);

  return {
    values: {
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      groupIds: form.groupIds,
      note: form.note,
    },
    errors: form.errors,
    meta: {
      isSubmitting: isSubmitting || Boolean(clubId && registerPlayerHook?.loading),
      organizationId,
      canPickGroups: Boolean(organizationId),
      canRegisterInClub,
      isOpen,
    },
    handlers: {
      setField,
      onClose: handleClose,
      onSubmit,
      onSave,
    },
  };
}
