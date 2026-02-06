import type { useIntl } from 'react-intl';

export type BulkGroupsFormValidationResult =
  | { ok: true }
  | { ok: false; errors: BulkGroupsFormValidationErrors };
export interface BulkGroupsFormValidationErrors {
  groupIds?: string;
}
export function validateBulkGroupsForm(
  groupIds: string[],
  intl: ReturnType<typeof useIntl>
): BulkGroupsFormValidationResult {
  const errors: BulkGroupsFormValidationErrors = {};

  if (groupIds.length === 0) {
    errors.groupIds = intl.formatMessage({
      id: 'players.bulkActions.dialog.errors.groupsRequired',
    });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
