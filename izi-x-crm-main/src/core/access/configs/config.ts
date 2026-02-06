/**
 * Single source of truth for access keys.
 *
 * DRY principle:
 * - dependencies are declared here
 * - permissions are inherited through the dependency graph automatically
 */
export type AccessKeyConfig<K extends string = string> = {
  /** Dependency graph: a key implies all permissions of its dependencies. */
  dependsOn?: readonly K[];
  /** Route gating: key is available only for organization owners. */
  ownerOnly?: boolean;
  /** Route gating: key is available only for roles with fullAccess = true. */
  requireFullAccess?: boolean;
};

export const ACCESS_CONFIG_RAW = {
  // ===== Club =====
  'club.base': {
    dependsOn: ['org.base'],
  },

  'club.admin': {
    dependsOn: ['club.base'],
  },

  'club.schedules': {
    dependsOn: ['club.base'],
  },

  'club.equipment': {
    dependsOn: ['club.base'],
  },

  'club.catalog': {
    dependsOn: ['club.base', 'club.schedules', 'club.equipment'],
  },

  'club.screensavers': {
    dependsOn: ['club.base', 'club.schedules', 'club.equipment'],
  },

  'club.warehouse': {
    dependsOn: ['club.base'],
  },

  'club.finance.cashShifts': {
    dependsOn: ['club.base'],
  },

  'club.finance.op.withdraw': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.refund': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.creditGamingBalance': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.debitGamingBalance': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.creditBonusBalance': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.debitBonusBalance': {
    dependsOn: ['club.base'],
  },
  'club.finance.op.cashTransfer': {
    dependsOn: ['club.base'],
  },

  // ===== Org =====
  'org.base': {
    // No strict requires: access to organization is determined by server-side memberships/owner.
  },

  'org.users': {
    requireFullAccess: true,
  },

  'org.roles': {
    requireFullAccess: true,
  },
  'org.settings': {
    ownerOnly: true,
  },

  'org.integrations': {
    dependsOn: ['org.base'],
  },

  'org.transactionTags': {
    dependsOn: ['org.base'],
  },

  'org.audit': {
    dependsOn: ['org.base'],
  },

  'org.automation': {
    dependsOn: ['org.base'],
  },

  'org.playerGroups': {
    dependsOn: ['org.base'],
  },

  'org.marketing': {
    dependsOn: ['org.base', 'org.playerGroups'],
  },
} as const;

export type AccessKey = keyof typeof ACCESS_CONFIG_RAW;
export type ClubAccessKey = Extract<AccessKey, `club.${string}`>;
export type OrgAccessKey = Extract<AccessKey, `org.${string}`>;
export const ACCESS_CONFIG: Record<AccessKey, AccessKeyConfig<AccessKey>> = ACCESS_CONFIG_RAW;
