import { useContext } from 'react';
import { useTransactionTagList } from './useTransactionTagList';
import { OrgContext } from '@/src/pages/crm/hooks';

/**
 * Hook for getting transaction tags (for use in entity views)
 * Returns tags in a format compatible with mock data structure
 * @param organizationId - Optional organization ID. If not provided, will try to get from OrgContext
 */
export function useTransactionTags(organizationId?: string) {
  const orgContext = useContext(OrgContext);
  const effectiveOrganizationId = organizationId || orgContext?.organizationId;

  if (!effectiveOrganizationId) {
    return { tags: [] };
  }

  const { tags } = useTransactionTagList({ organizationId: effectiveOrganizationId });

  return {
    tags: tags.map((tag) => ({
      id: tag.id,
      title: tag.title,
      applicableTypes: tag.applicableTypes ?? [],
      applicableSubjects: tag.applicableSubjects ?? [],
      applicableAccountTypes: tag.applicableAccountTypes ?? [],
      applicableDirections: tag.applicableDirections ?? [],
    })),
  };
}
