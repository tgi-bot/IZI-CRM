import type { MessageKey } from '@/src/generated/messages';
import { SystemUserRole } from '@graphql/generated/graphql';

export const SYSTEM_USER_ROLE_LABEL_IDS: Record<SystemUserRole, MessageKey> = {
  [SystemUserRole.Administrator]: 'roles.system.ADMINISTRATOR',
} satisfies Record<SystemUserRole, MessageKey>;
