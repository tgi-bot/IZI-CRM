import { useMemo } from 'react';
import {
  PlayerGroupFieldsForPlayersFragmentDoc,
  type ClubPlayerListFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { usePlayerGroupSelectLazyLoad } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';

export function usePlayerGroupsData(player: ClubPlayerListFieldsFragment) {
  const { organizationId } = useCurrentOrganization();
  const groupsLazyLoad = usePlayerGroupSelectLazyLoad({ enabled: Boolean(organizationId) });

  const groupOptions = useMemo(() => {
    const options: Array<{ value: string; label: string }> = [];

    if (player.groups) {
      player.groups.forEach((group) => {
        const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, group);

        options.push({ value: groupData.id, label: groupData.name });
      });
    }

    return options;
  }, [player.groups]);

  return {
    organizationId,
    loadGroupsPage: groupsLazyLoad.loadPage,
    loadGroupOne: groupsLazyLoad.loadOne,
    groupOptions,
  };
}
