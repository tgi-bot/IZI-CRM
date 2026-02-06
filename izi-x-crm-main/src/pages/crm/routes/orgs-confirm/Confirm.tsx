import type { ReactNode } from 'react';
import { useConfirmInvite } from './hooks/useConfirmInvite';
import { ConfirmInviteView } from './views/ConfirmInviteView';

export function Confirm(props: { organizationId: string; orgName: string }): ReactNode {
  const hook = useConfirmInvite({ organizationId: props.organizationId, orgName: props.orgName });

  return (
    <ConfirmInviteView
      orgName={hook.orgName}
      loading={hook.loading}
      onAccept={hook.handleAccept}
      onDecline={hook.handleDecline}
    />
  );
}
