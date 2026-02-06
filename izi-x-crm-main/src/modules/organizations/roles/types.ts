import type { MessageKey } from '@/src/generated/messages';

export type PermissionSectionConfig<TPermission extends string> = {
  title: MessageKey;
  items: readonly {
    title: MessageKey;
    permissions: readonly TPermission[];
  }[];
};
export type RoleUpsertPayload<TOrgPermission extends string, TClubPermission extends string> = {
  name: string;
  fullAccess: boolean;
  orgPermissions: readonly TOrgPermission[];
  clubPermissions: readonly TClubPermission[];
};
