import {
  Settings,
  FileText,
  Building2,
  Plug,
  Lock,
  Zap,
  Megaphone,
  Ticket,
  Users as UsersIcon,
} from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { Settings as OrganizationSettings } from '@/src/modules/organizations/settings';
import { AuditLogs } from '@/src/modules/organizations/audit-log';
import { Providers } from '@/src/modules/organizations/providers';
import { PaymentsConfigs } from '@/src/modules/organizations/payments-configs';
import { NotificationsConfigs } from '@/src/modules/organizations/notifications-configs';
import { ClubsList } from '@/src/modules/organizations/club-list';
import { Roles } from '@/src/modules/organizations/roles';
import { Users } from '@/src/modules/organizations/users';
import { Campaigns } from '@/src/modules/organizations/marketing/campaigns';
import { PromoCodes, PromoCodeActivations } from '@/src/modules/organizations/promo-codes';
import { Automation } from '@/src/modules/organizations/automation';
import type { SectionConfig } from './types';
import { PlayersGroups } from '@/src/modules/clubs/players-groups';
import { TransactionTags } from '@/src/modules/clubs/transaction-tags';
import { useShowPrototypes } from './hooks/useShowPrototypes';
import { filterPrototypesSectionsConfig } from './utils/filterPrototypesSectionsConfig';
import { useAccess } from '@/src/core';
import { filterAccessSectionsConfig } from './utils/filterAccessSectionsConfig';

export function useOrganizationsSectionsConfig(): SectionConfig[] {
  const intl = useIntl();
  const [showPrototypes] = useShowPrototypes();
  const access = useAccess();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const sections: [SectionConfig, ...SectionConfig[]] = [
    {
      title: t('sidebar.organizationPages.sections.management'),
      items: [
        {
          title: t('sidebar.organizationPages.items.clubs'),
          icon: Building2,
          pages: [
            {
              id: 'clubs',
              title: t('sidebar.organizationPages.items.clubs'),
              module: ClubsList,
              access: undefined,
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.users'),
          icon: Lock,
          pages: [
            {
              id: 'users',
              title: t('permissions.org.sections.users.title'),
              module: Users,
              access: 'org.users',
            },
            {
              id: 'roles',
              title: t('sidebar.organizationPages.items.roles'),
              module: Roles,
              access: 'org.roles',
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.providers'),
          icon: Plug,
          pages: [
            {
              id: 'providers',
              title: t('sidebar.organizationPages.items.providers'),
              module: Providers,
              access: 'org.integrations',
            },
            {
              id: 'payments-configs',
              title: t('sidebar.organizationPages.items.paymentsConfigs'),
              module: PaymentsConfigs,
              access: 'org.integrations',
            },
            {
              id: 'notifications-configs',
              title: t('sidebar.organizationPages.items.notificationsConfigs'),
              module: NotificationsConfigs,
              access: 'org.marketing',
              isPrototype: true,
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.auditLog'),
          icon: FileText,
          isPrototype: true,
          pages: [
            {
              id: 'audit-log',
              title: t('sidebar.organizationPages.items.auditLog'),
              module: AuditLogs,
              access: 'org.audit',
            },
          ],
        },
        {
          title: t('sidebar.orgItems.main.automation'),
          icon: Zap,
          isPrototype: true,
          pages: [
            {
              id: 'automation',
              title: t('sidebar.orgItems.main.automation'),
              module: Automation,
              access: 'org.automation',
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.settings'),
          icon: Settings,
          pages: [
            {
              id: 'management-player-groups',
              title: t('sidebar.organizationPages.items.playerGroups'),
              module: PlayersGroups,
              access: 'org.playerGroups',
            },
            {
              id: 'management-transaction-tags',
              title: t('permissions.org.items.transactionTags.title'),
              module: TransactionTags,
              access: 'org.transactionTags',
            },
            {
              id: 'settings',
              title: t('sidebar.organizationPages.items.organization'),
              module: OrganizationSettings,
              access: 'org.settings',
            },
          ],
        },
      ],
    },
    {
      title: t('sidebar.orgItems.main.marketing'),
      items: [
        {
          title: t('sidebar.organizationPages.items.campaigns'),
          icon: Megaphone,
          isPrototype: true,
          pages: [
            {
              id: 'campaigns',
              title: t('sidebar.organizationPages.items.campaigns'),
              module: Campaigns,
              access: 'org.marketing',
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.playerGroups'),
          icon: UsersIcon,
          isPrototype: true,
          pages: [
            {
              id: 'players-groups',
              title: t('sidebar.organizationPages.items.playerGroups'),
              module: PlayersGroups,
              access: 'org.playerGroups',
            },
          ],
        },
        {
          title: t('sidebar.organizationPages.items.promoCodes'),
          icon: Ticket,
          isPrototype: true,
          pages: [
            {
              id: 'promo-codes',
              title: t('sidebar.organizationPages.items.promoCodes'),
              module: PromoCodes,
              access: 'org.marketing',
            },
            {
              id: 'promo-code-activations',
              title: 'Активации',
              module: PromoCodeActivations,
              access: 'org.marketing',
            },
          ],
        },
      ],
    },
  ];

  const effective = filterPrototypesSectionsConfig(sections, Boolean(showPrototypes));

  return filterAccessSectionsConfig(effective, access.hasAll);
}
