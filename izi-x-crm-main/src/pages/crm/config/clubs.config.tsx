import {
  UsersRound,
  HardDrive,
  Ticket,
  Image,
  Receipt,
  Boxes,
  Package,
  Gift,
  FileText,
  Monitor,
  Clock,
} from 'lucide-react';
import { useIntl } from 'react-intl';
import { Players } from '@/src/modules/clubs/players';
import { PlayersGroups } from '@/src/modules/clubs/players-groups';
import { Devices } from '@/src/modules/clubs/devices';
import { Zones } from '@/src/modules/clubs/zones';
import { Tariffs } from '@/src/modules/clubs/tariffs';
import { Schedules } from '@/src/modules/clubs/schedules';
import { TariffGroups } from '@/src/modules/clubs/tariffs-groups';
import { TariffDiscounts } from '@/src/modules/clubs/tariff-discounts';
import { Screensavers } from '@/src/modules/clubs/screensavers';
import { Banners } from '@/src/modules/clubs/banners';
import { Transactions } from '@/src/modules/clubs/transactions';
import { TransactionTags } from '@/src/modules/clubs/transaction-tags';
import { Sessions } from '@/src/modules/clubs/sessions';
import { ControlCenter } from '@/src/modules/clubs/control-center';
import { ShiftDashboard } from '@/src/modules/clubs/shifts/components/ShiftDashboard';
import { ShiftDashboardSimplified } from '@/src/modules/clubs/shifts/components/ShiftDashboardSimplified';
import { ShiftHistory } from '@/src/modules/clubs/shifts/components/ShiftHistory';
import { ShiftHistorySimplified } from '@/src/modules/clubs/shifts/components/ShiftHistorySimplified';
import { Products } from '@/src/modules/clubs/products';
import { ProductCategories } from '@/src/modules/clubs/products-categories';
import { Promotions } from '@/src/modules/clubs/promotions';
import { ProductsDiscounts } from '@/src/modules/clubs/products-discounts';
import { Orders } from '@/src/modules/clubs/orders';
import { OrdersTariff } from '@/src/modules/clubs/orders-tariff';
import { OrdersProduct } from '@/src/modules/clubs/orders-product';
import { OrdersCombo } from '@/src/modules/clubs/orders-combo';
import { Combos } from '@/src/modules/clubs/combos';
import { WarehouseHistory } from '@/src/modules/clubs/warehouse-history';
import { WarehouseOperation } from '@/src/modules/clubs/warehouse/WarehouseOperation';
import { BarOrders } from '@/src/modules/clubs/bar-orders';
import { BarOrdersMap } from '@/src/modules/clubs/bar-orders-map';
import type { SectionConfig } from './types';
import type { MessageKey } from '@/src/generated/messages';
import { WarehouseOperationType } from '@graphql/generated/graphql';
import { useShowPrototypes } from './hooks/useShowPrototypes';
import { filterPrototypesSectionsConfig } from './utils/filterPrototypesSectionsConfig';
import { useAccess } from '@/src/core';
import { filterAccessSectionsConfig } from './utils/filterAccessSectionsConfig';

export function useClubsSectionsConfig(): SectionConfig[] {
  const intl = useIntl();
  const [showPrototypes] = useShowPrototypes();
  const access = useAccess();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const sections: [SectionConfig, ...SectionConfig[]] = [
    {
      title: t('sidebar.sections.main'),
      items: [
        {
          title: 'Смена',
          icon: Clock,
          pages: [
            {
              id: 'shift-dashboard-simple',
              title: 'Дашборд',
              module: ShiftDashboardSimplified,
              access: 'club.base',
            },
            {
              id: 'shift-history',
              title: 'История смен',
              module: ShiftHistorySimplified,
              access: 'club.base',
            },
          ],
        },
        {
          title: 'Смена v2',
          icon: Clock,
          pages: [
            {
              id: 'shift-dashboard',
              title: 'Дашборд',
              module: ShiftDashboard,
              access: 'club.base',
            },
            {
              id: 'shift-history-v2',
              title: 'История смен',
              module: ShiftHistory,
              access: 'club.base',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.main.hall'),
          icon: Monitor,
          pages: [
            {
              id: 'control-center',
              title: t('sidebar.clubItems.main.controlCenter'),
              module: ControlCenter,
              access: 'club.base',
            },
            {
              id: 'sessions',
              title: t('sidebar.clubItems.main.sessionsList'),
              module: Sessions,
              access: 'club.base',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.main.barOrders'),
          icon: Package,
          pages: [
            {
              id: 'bar-orders-map',
              title: t('sidebar.clubItems.main.barOrdersMap'),
              module: BarOrdersMap,
              access: 'club.base',
            },
            {
              id: 'bar-orders',
              title: t('sidebar.clubItems.main.barOrdersHistory'),
              module: BarOrders,
              access: 'club.base',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.main.orders'),
          icon: FileText,
          pages: [
            {
              id: 'orders',
              title: t('sidebar.clubItems.main.orders'),
              module: Orders,
              access: 'club.base',
            },
            {
              id: 'players-tariffs',
              title: t('sidebar.clubItems.crm.salesTariffs'),
              module: OrdersTariff,
              access: 'club.base',
            },
            {
              id: 'players-products',
              title: t('sidebar.clubItems.crm.salesProducts'),
              module: OrdersProduct,
              access: 'club.base',
            },
            {
              id: 'players-combos',
              title: t('sidebar.clubItems.crm.salesCombos'),
              module: OrdersCombo,
              access: 'club.base',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.crm.clients'),
          icon: UsersRound,
          pages: [
            {
              id: 'players',
              title: t('sidebar.clubItems.crm.clients'),
              module: Players,
              access: 'club.base',
            },
            {
              id: 'players-groups',
              title: t('sidebar.clubItems.crm.playerGroups'),
              module: PlayersGroups,
              access: 'club.base',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.crm.warehouse'),
          icon: Boxes,
          pages: [
            {
              id: 'warehouse-history',
              title: t('sidebar.clubItems.crm.warehouseHistory'),
              module: WarehouseHistory,
              access: 'club.warehouse',
            },
            {
              id: 'warehouse-receipt',
              title: t('sidebar.clubItems.crm.warehouseReceipt'),
              module: () => <WarehouseOperation operationType={WarehouseOperationType.Receipt} />,
              access: 'club.warehouse',
            },
            {
              id: 'warehouse-writeoff',
              title: t('sidebar.clubItems.crm.warehouseWriteoff'),
              module: () => <WarehouseOperation operationType={WarehouseOperationType.WriteOff} />,
              access: 'club.warehouse',
            },
            {
              id: 'warehouse-inventory',
              title: t('sidebar.clubItems.crm.warehouseInventory'),
              module: () => <WarehouseOperation operationType={WarehouseOperationType.Inventory} />,
              access: 'club.warehouse',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.crm.transactions'),
          icon: Receipt,
          pages: [
            {
              id: 'transactions',
              title: t('sidebar.clubItems.crm.transactions'),
              module: Transactions,
              access: 'club.base',
            },
            {
              id: 'transaction-tags',
              title: t('sidebar.clubItems.crm.transactionTags'),
              module: TransactionTags,
              access: 'org.transactionTags',
            },
          ],
        },
      ],
    },
    {
      title: t('sidebar.sections.catalog'),
      items: [
        {
          title: t('sidebar.clubItems.settings.tariffs'),
          icon: Ticket,
          pages: [
            {
              id: 'tariffs',
              title: t('sidebar.clubItems.settings.tariffs'),
              module: Tariffs,
              access: 'club.catalog',
            },
            {
              id: 'tariff-discounts',
              title: t('sidebar.clubItems.settings.tariffDiscounts'),
              module: TariffDiscounts,
              access: 'club.catalog',
            },
            {
              id: 'tariffs-schedules',
              title: t('sidebar.clubItems.settings.tariffSchedules'),
              module: Schedules,
              access: 'club.schedules',
            },
            {
              id: 'tariffs-groups',
              title: t('sidebar.clubItems.settings.tariffCategories'),
              module: TariffGroups,
              access: 'club.catalog',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.settings.products'),
          icon: Boxes,
          pages: [
            {
              id: 'products',
              title: t('sidebar.clubItems.settings.products'),
              module: Products,
              access: 'club.catalog',
            },
            {
              id: 'products-categories',
              title: t('sidebar.clubItems.settings.productCategories'),
              module: ProductCategories,
              access: 'club.catalog',
            },
            {
              id: 'discounts',
              title: t('sidebar.clubItems.settings.discounts'),
              module: ProductsDiscounts,
              access: 'club.catalog',
            },
            {
              id: 'promotions',
              title: t('sidebar.clubItems.settings.promotions'),
              module: Promotions,
              access: 'club.catalog',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.settings.combos'),
          icon: Gift,
          pages: [
            {
              id: 'combos',
              title: t('sidebar.clubItems.settings.combos'),
              module: Combos,
              access: 'club.catalog',
            },
          ],
        },
      ],
    },
    {
      title: t('sidebar.sections.equipment'),
      items: [
        {
          title: t('sidebar.clubItems.settings.devices'),
          icon: HardDrive,
          pages: [
            {
              id: 'devices',
              title: t('sidebar.clubItems.settings.devices'),
              module: Devices,
              access: 'club.equipment',
            },
            {
              id: 'zones',
              title: t('sidebar.clubItems.settings.zones'),
              module: Zones,
              access: 'club.equipment',
            },
          ],
        },
        {
          title: t('sidebar.clubItems.settings.screensavers'),
          icon: Image,
          pages: [
            {
              id: 'screensavers',
              title: t('sidebar.clubItems.settings.screensavers'),
              module: Screensavers,
              access: 'club.screensavers',
            },
            {
              id: 'banners',
              title: t('sidebar.clubItems.settings.banners'),
              module: Banners,
              access: 'club.screensavers',
            },
            {
              id: 'schedules',
              title: t('sidebar.clubItems.settings.schedules'),
              module: Schedules,
              access: 'club.schedules',
            },
          ],
        },
      ],
    },
  ];

  const effective = filterPrototypesSectionsConfig(sections, Boolean(showPrototypes));

  return filterAccessSectionsConfig(effective, access.hasAll);
}
