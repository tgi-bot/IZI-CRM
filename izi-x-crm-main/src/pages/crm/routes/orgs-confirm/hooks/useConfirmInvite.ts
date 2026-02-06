import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  ConfirmOrganizationUserInviteDocument,
  RemoveOrganizationUserDocument,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useAppRouter } from '@/src/core';
import { useCurrentUserProfile } from '@/src/core';

export function useConfirmInvite(params: { organizationId: string; orgName: string }) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const router = useAppRouter();
  const user = useCurrentUserProfile();

  const [confirmMutation, confirmState] = useMutation(ConfirmOrganizationUserInviteDocument, {});

  const [removeUserMutation, removeState] = useMutation(RemoveOrganizationUserDocument, {});

  const handleAccept = useCallback(async (): Promise<void> => {
    await confirmMutation({
      variables: {
        organizationId: params.organizationId,
      },
    });

    snackbar.success(intl.formatMessage({ id: 'confirm.acceptSuccess' }));
    router.navigate.organizationClubs(params.organizationId);
  }, [confirmMutation, intl, params.organizationId, router]);

  const handleDecline = useCallback(async (): Promise<void> => {
    await removeUserMutation({
      variables: { input: { organizationId: params.organizationId, userId: user.id } },
    });

    router.navigate.crmOrgs({ replace: true });
  }, [params.organizationId, removeUserMutation, router, user.id]);

  return {
    loading: confirmState.loading || removeState.loading,
    orgName: params.orgName,
    handleAccept,
    handleDecline,
  };
}
