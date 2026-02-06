import { ClubPermissions, OrgPermissions } from '@graphql/generated/graphql';
import type { AccessKey, ClubAccessKey } from './config';

/**
 * Compile-time guarantee:
 * - every backend permission MUST belong to exactly one "owner" access key.
 * - if backend adds a permission and codegen updates enums => this file must be updated or build fails.
 */

export const CLUB_PERMISSION_OWNER = {
  // ===== club.base (core CRM access) =====
  [ClubPermissions.AccountRead]: 'club.base',
  [ClubPermissions.Charge]: 'club.base',
  [ClubPermissions.ClubPlayerCreate]: 'club.base',
  [ClubPermissions.ClubPlayerDelete]: 'club.base',
  [ClubPermissions.ClubPlayerEdit]: 'club.base',
  [ClubPermissions.ClubPlayerRead]: 'club.base',
  [ClubPermissions.ClubRead]: 'club.base',
  [ClubPermissions.ComboRead]: 'club.base',
  [ClubPermissions.DeviceCommand]: 'club.base',
  [ClubPermissions.DeviceHoldCreate]: 'club.base',
  [ClubPermissions.DeviceHoldDelete]: 'club.base',
  [ClubPermissions.DeviceHoldRead]: 'club.base',
  [ClubPermissions.ManageBarOrders]: 'club.base',
  [ClubPermissions.OrderCreate]: 'club.base',
  [ClubPermissions.OrderDelete]: 'club.base',
  [ClubPermissions.OrderEdit]: 'club.base',
  [ClubPermissions.OrderPay]: 'club.base',
  [ClubPermissions.OrderRead]: 'club.base',
  [ClubPermissions.PlayerGroupAssign]: 'club.base',
  [ClubPermissions.PlayerGroupRead]: 'club.base',
  [ClubPermissions.ProductCategoryRead]: 'club.base',
  [ClubPermissions.ProductDiscountRead]: 'club.base',
  [ClubPermissions.ProductRead]: 'club.base',
  [ClubPermissions.PromotionRead]: 'club.base',
  [ClubPermissions.ScheduleRead]: 'club.base',
  [ClubPermissions.SessionCreate]: 'club.base',
  [ClubPermissions.SessionDelete]: 'club.base',
  [ClubPermissions.SessionEdit]: 'club.base',
  [ClubPermissions.SessionRead]: 'club.base',
  [ClubPermissions.TariffDiscountRead]: 'club.base',
  [ClubPermissions.TariffGroupRead]: 'club.base',
  [ClubPermissions.TariffRead]: 'club.base',
  [ClubPermissions.TopUp]: 'club.base',
  [ClubPermissions.TransactionRead]: 'club.base',
  [ClubPermissions.TransactionUpdate]: 'club.base',
  [ClubPermissions.DeviceRead]: 'club.base',
  [ClubPermissions.ZoneRead]: 'club.base',

  // ===== club.catalog (catalog management) =====
  [ClubPermissions.ComboCreate]: 'club.catalog',
  [ClubPermissions.ComboDelete]: 'club.catalog',
  [ClubPermissions.ComboEdit]: 'club.catalog',
  [ClubPermissions.ProductCategoryCreate]: 'club.catalog',
  [ClubPermissions.ProductCategoryDelete]: 'club.catalog',
  [ClubPermissions.ProductCategoryEdit]: 'club.catalog',
  [ClubPermissions.ProductCreate]: 'club.catalog',
  [ClubPermissions.ProductDelete]: 'club.catalog',
  [ClubPermissions.ProductDiscountCreate]: 'club.catalog',
  [ClubPermissions.ProductDiscountDelete]: 'club.catalog',
  [ClubPermissions.ProductDiscountEdit]: 'club.catalog',
  [ClubPermissions.ProductEdit]: 'club.catalog',
  [ClubPermissions.PromotionCreate]: 'club.catalog',
  [ClubPermissions.PromotionDelete]: 'club.catalog',
  [ClubPermissions.PromotionEdit]: 'club.catalog',
  [ClubPermissions.TariffCreate]: 'club.catalog',
  [ClubPermissions.TariffDelete]: 'club.catalog',
  [ClubPermissions.TariffDiscountCreate]: 'club.catalog',
  [ClubPermissions.TariffDiscountDelete]: 'club.catalog',
  [ClubPermissions.TariffDiscountEdit]: 'club.catalog',
  [ClubPermissions.TariffEdit]: 'club.catalog',
  [ClubPermissions.TariffGroupCreate]: 'club.catalog',
  [ClubPermissions.TariffGroupDelete]: 'club.catalog',
  [ClubPermissions.TariffGroupEdit]: 'club.catalog',

  // ===== club.equipment (devices & zones) =====
  [ClubPermissions.DeviceCreate]: 'club.equipment',
  [ClubPermissions.DeviceDelete]: 'club.equipment',
  [ClubPermissions.DeviceEdit]: 'club.equipment',
  [ClubPermissions.DevicePairingCodeCreate]: 'club.equipment',
  [ClubPermissions.DeviceRestore]: 'club.equipment',
  [ClubPermissions.ZoneCreate]: 'club.equipment',
  [ClubPermissions.ZoneDelete]: 'club.equipment',
  [ClubPermissions.ZoneEdit]: 'club.equipment',

  // ===== club.schedules =====
  [ClubPermissions.ScheduleCreate]: 'club.schedules',
  [ClubPermissions.ScheduleDelete]: 'club.schedules',
  [ClubPermissions.ScheduleEdit]: 'club.schedules',

  // ===== club.screensavers (banners) =====
  [ClubPermissions.ScreensaverRuleCreate]: 'club.screensavers',
  [ClubPermissions.ScreensaverRuleDelete]: 'club.screensavers',
  [ClubPermissions.ScreensaverRuleEdit]: 'club.screensavers',
  [ClubPermissions.ScreensaverRuleRead]: 'club.screensavers',
  [ClubPermissions.ScreensaverRuleRestore]: 'club.screensavers',
  [ClubPermissions.WidgetRuleCreate]: 'club.screensavers',
  [ClubPermissions.WidgetRuleDelete]: 'club.screensavers',
  [ClubPermissions.WidgetRuleEdit]: 'club.screensavers',
  [ClubPermissions.WidgetRuleRead]: 'club.screensavers',
  [ClubPermissions.WidgetRuleRestore]: 'club.screensavers',

  // ===== club.warehouse =====
  [ClubPermissions.WarehouseInventory]: 'club.warehouse',
  [ClubPermissions.WarehouseRead]: 'club.warehouse',
  [ClubPermissions.WarehouseReceipt]: 'club.warehouse',
  [ClubPermissions.WarehouseWriteOff]: 'club.warehouse',

  // ===== club.finance.cashShifts =====
  [ClubPermissions.CashShiftClose]: 'club.finance.cashShifts',
  [ClubPermissions.CashShiftOpen]: 'club.finance.cashShifts',
  [ClubPermissions.CashShiftRead]: 'club.finance.cashShifts',

  // ===== club.finance.ops =====
  [ClubPermissions.CreditBonusBalance]: 'club.finance.op.creditBonusBalance',
  [ClubPermissions.CreditGamingBalance]: 'club.finance.op.creditGamingBalance',
  [ClubPermissions.DebitBonusBalance]: 'club.finance.op.debitBonusBalance',
  [ClubPermissions.DebitGamingBalance]: 'club.finance.op.debitGamingBalance',
  [ClubPermissions.Refund]: 'club.finance.op.refund',
  [ClubPermissions.TransferCashIn]: 'club.finance.op.cashTransfer',
  [ClubPermissions.TransferCashOut]: 'club.finance.op.cashTransfer',
  [ClubPermissions.Withdraw]: 'club.finance.op.withdraw',

  // ===== club.admin =====
  [ClubPermissions.ClubEdit]: 'club.admin',
  [ClubPermissions.ClubDelete]: 'club.admin',
} satisfies Record<ClubPermissions, ClubAccessKey>;

export const ORG_PERMISSION_OWNER = {
  // ===== org.base =====
  [OrgPermissions.PlayerGroupRead]: 'org.base',
  [OrgPermissions.TransactionTagRead]: 'org.base',
  [OrgPermissions.CashboxProviderConfigRead]: 'org.base',
  [OrgPermissions.PaymentMethodConfigRead]: 'org.base',

  // ===== org.audit =====
  [OrgPermissions.AuditLogRead]: 'org.audit',

  // ===== org.automation =====
  [OrgPermissions.AutomationRuleCreate]: 'org.automation',
  [OrgPermissions.AutomationRuleDelete]: 'org.automation',
  [OrgPermissions.AutomationRuleEdit]: 'org.automation',
  [OrgPermissions.AutomationRuleRead]: 'org.automation',
  [OrgPermissions.AutomationRunRead]: 'org.automation',

  // ===== org.integrations =====
  [OrgPermissions.CashboxProviderConfigDelete]: 'org.integrations',
  [OrgPermissions.CashboxProviderConfigEdit]: 'org.integrations',
  [OrgPermissions.CashboxProviderCreate]: 'org.integrations',
  [OrgPermissions.CashboxProviderDelete]: 'org.integrations',
  [OrgPermissions.CashboxProviderEdit]: 'org.integrations',
  [OrgPermissions.CashboxProviderRead]: 'org.base',
  [OrgPermissions.PaymentMethodConfigDelete]: 'org.integrations',
  [OrgPermissions.PaymentMethodConfigEdit]: 'org.integrations',
  [OrgPermissions.PaymentProviderCreate]: 'org.integrations',
  [OrgPermissions.PaymentProviderDelete]: 'org.integrations',
  [OrgPermissions.PaymentProviderEdit]: 'org.integrations',
  [OrgPermissions.PaymentProviderRead]: 'org.integrations',

  // ===== org.playerGroups =====
  [OrgPermissions.PlayerGroupCreate]: 'org.playerGroups',
  [OrgPermissions.PlayerGroupDelete]: 'org.playerGroups',
  [OrgPermissions.PlayerGroupEdit]: 'org.playerGroups',

  // ===== org.transactionTags =====
  [OrgPermissions.TransactionTagCreate]: 'org.transactionTags',
  [OrgPermissions.TransactionTagDelete]: 'org.transactionTags',
  [OrgPermissions.TransactionTagEdit]: 'org.transactionTags',

  // ===== org.marketing =====
  [OrgPermissions.NotificationCreate]: 'org.marketing',
  [OrgPermissions.NotificationRead]: 'org.marketing',
} satisfies Record<OrgPermissions, AccessKey>;
