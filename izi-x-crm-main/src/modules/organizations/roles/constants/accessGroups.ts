import type { AccessKey } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';

export type AccessKeyLabelKey = Extract<AccessKey, MessageKey>;

export type AccessGroupItem =
  | {
      key: AccessKeyLabelKey;
      hintKey?: MessageKey;
    }
  | {
      type: 'disabled';
      titleKey: MessageKey;
      hintKey?: MessageKey;
    };
export type AccessGroup = {
  titleKey: MessageKey;
  hintKey?: MessageKey;
  items: AccessGroupItem[];
};
export const CLUB_ACCESS_GROUPS: AccessGroup[] = [
  {
    titleKey: 'roles.accessKeys.club.groups.operationsAndDevices.title',
    items: [
      { key: 'club.base', hintKey: 'roles.accessKeys.club.items.base.hint' },
      {
        key: 'club.equipment',
      },
      {
        key: 'club.screensavers',
      },
      { key: 'club.warehouse' },
    ],
  },
  {
    titleKey: 'roles.accessKeys.club.groups.finance.title',
    items: [{ key: 'club.catalog' }, { key: 'club.schedules' }, { key: 'club.admin' }],
  },
  {
    titleKey: 'roles.accessKeys.club.groups.financeOperations.title',
    items: [
      {
        key: 'club.finance.op.creditGamingBalance',
      },
      {
        key: 'club.finance.op.debitGamingBalance',
      },
      {
        key: 'club.finance.op.creditBonusBalance',
      },
      {
        key: 'club.finance.op.debitBonusBalance',
      },
      {
        key: 'club.finance.op.refund',
      },
    ],
  },
];
export const ORG_ACCESS_GROUPS: AccessGroup[] = [
  {
    titleKey: 'roles.accessKeys.org.groups.fullAccessRequired.title',
    hintKey: 'roles.accessKeys.org.groups.fullAccessRequired.hint',
    items: [
      {
        type: 'disabled',
        titleKey: 'roles.accessKeys.org.items.usersAndRolesFullAccessOnly.label',
      },
      {
        type: 'disabled',
        titleKey: 'roles.accessKeys.org.items.clubCreateFullAccessOnly.label',
      },
    ],
  },
  {
    titleKey: 'roles.accessKeys.org.groups.generalSettings.title',
    items: [
      {
        key: 'org.integrations',
      },
      { key: 'org.playerGroups' },
      {
        key: 'org.transactionTags',
      },
    ],
  },
];
