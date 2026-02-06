import type { ReactNode } from 'react';
import type { ClubPlayerRegistrationFieldsFragment } from '@graphql/generated/graphql';
import { useCreateClientModal } from './hooks/useCreateClientModal';
import { CreateClientModalView } from './views/CreateClientModalView';
import type { CreateClientFormState } from './types';

export { EMPTY_CREATE_CLIENT_FORM, type CreateClientFormState } from './types';

export interface CreateClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateClient?: (data: CreateClientFormState) => Promise<string | void>;
  onSuccess?: (playerId: string, clubPlayer?: ClubPlayerRegistrationFieldsFragment) => void;
  clubId?: string;
  organizationId?: string;
}
export function CreateClientModal({
  isOpen,
  onClose,
  onCreateClient,
  onSuccess,
  clubId,
  organizationId: organizationIdProp,
}: CreateClientModalProps): ReactNode {
  const modal = useCreateClientModal({
    isOpen,
    onClose,
    onCreateClient,
    onSuccess,
    clubId,
    organizationId: organizationIdProp,
  });

  return (
    <CreateClientModalView
      isOpen={isOpen}
      clubId={clubId}
      organizationId={modal.meta.organizationId}
      values={modal.values}
      errors={modal.errors}
      isSubmitting={modal.meta.isSubmitting}
      canPickGroups={modal.meta.canPickGroups}
      handlers={{
        onClose: modal.handlers.onClose,
        onSubmit: modal.handlers.onSubmit,
        onSave: modal.handlers.onSave,
        setField: modal.handlers.setField,
      }}
    />
  );
}
