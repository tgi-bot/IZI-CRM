import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  ResendOrganizationUserInviteDocument,
  type ResendOrganizationUserInviteMutation,
  type ResendOrganizationUserInviteMutationVariables,
  type UserFieldsFragment,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';

export function useUserResendInvite() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const [resendingUserId, setResendingUserId] = useState<string | null>(null);

  const [resendInviteMutation, { loading }] = useMutation<
    ResendOrganizationUserInviteMutation,
    ResendOrganizationUserInviteMutationVariables
  >(ResendOrganizationUserInviteDocument, {
    refetchQueries: ['GetOrganizationUsers'],
    awaitRefetchQueries: true,
  });

  const resendInvite = async (user: UserFieldsFragment) => {
    const userName = user.user.name || user.user.email;

    setResendingUserId(user.userId);

    try {
      await resendInviteMutation({
        variables: {
          input: {
            organizationId: user.organizationId,
            userId: user.userId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'users.resendInvite.success' }, { name: userName })
      );
    } finally {
      setResendingUserId(null);
    }
  };

  return {
    loading,
    resendInvite,
    resendingUserId,
  };
}
