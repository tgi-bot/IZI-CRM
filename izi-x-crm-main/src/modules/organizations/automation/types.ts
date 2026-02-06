// ==================== Formula ====================

export interface FormulaVariable {
  key: string;
  label: string;
  description?: string;
}
// ==================== Triggers ====================
export enum TriggerType {
  EVENT = 'event',
  SCHEDULER = 'scheduler',
}
export enum TriggerEvent {
  SESSION_ENDED = 'session_ended',
  BALANCE_TOPPED_UP = 'balance_topped_up',
  PURCHASE_MADE = 'purchase_made',
  GROUP_ASSIGNED = 'group_assigned',
  GROUP_UNASSIGNED = 'group_unassigned',
  BALANCE_WITHDRAWN = 'balance_withdrawn',
}
export interface EventTrigger {
  type: TriggerType.EVENT;
  event: TriggerEvent;
}
export interface SchedulerTrigger {
  type: TriggerType.SCHEDULER;
  schedule: string; // cron expression
}
export type Trigger = EventTrigger | SchedulerTrigger;
// ==================== Conditions ====================
export enum ConditionType {
  TOTAL_HOURS = 'total_hours',
  VISIT_COUNT = 'visit_count',
  TOTAL_SPENT = 'total_spent',
  USER_GROUP = 'user_group',
  CURRENT_BALANCE = 'current_balance',
  BONUS_BALANCE = 'bonus_balance',
}
export enum ComparisonOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
  LESS_THAN = 'less_than',
  LESS_THAN_OR_EQUAL = 'less_than_or_equal',
}
export enum LogicalOperator {
  AND = 'and',
  OR = 'or',
}
export interface TotalHoursCondition {
  id: string;
  type: ConditionType.TOTAL_HOURS;
  operator: ComparisonOperator;
  value: number;
}
export interface VisitCountCondition {
  id: string;
  type: ConditionType.VISIT_COUNT;
  operator: ComparisonOperator;
  value: number;
}
export interface TotalSpentCondition {
  id: string;
  type: ConditionType.TOTAL_SPENT;
  operator: ComparisonOperator;
  value: number;
}
export interface UserGroupCondition {
  id: string;
  type: ConditionType.USER_GROUP;
  operator: ComparisonOperator.EQUALS | ComparisonOperator.NOT_EQUALS;
  groupId: string;
}
export interface CurrentBalanceCondition {
  id: string;
  type: ConditionType.CURRENT_BALANCE;
  operator: ComparisonOperator;
  value: number;
}
export interface BonusBalanceCondition {
  id: string;
  type: ConditionType.BONUS_BALANCE;
  operator: ComparisonOperator;
  value: number;
}
export type Condition =
  | TotalHoursCondition
  | VisitCountCondition
  | TotalSpentCondition
  | UserGroupCondition
  | CurrentBalanceCondition
  | BonusBalanceCondition;
export interface ConditionGroup {
  id: string;
  operator: LogicalOperator;
  conditions: (Condition | ConditionGroup)[];
}
// ==================== Actions ====================
export enum ActionType {
  ADD_BONUS = 'add_bonus',
  ASSIGN_GROUP = 'assign_group',
  SEND_PUSH = 'send_push',
  UNASSIGN_GROUP = 'unassign_group',
}
export interface AddBonusAction {
  type: ActionType.ADD_BONUS;
  amount?: number; // Для обратной совместимости
  formula?: string | null; // Формула в виде строки, переменные в формате {{variable_key}}
}
export interface AssignGroupAction {
  type: ActionType.ASSIGN_GROUP;
  groupId: string;
}
export interface SendPushAction {
  type: ActionType.SEND_PUSH;
  templateId?: string;
  message?: string;
}
export interface UnassignGroupAction {
  type: ActionType.UNASSIGN_GROUP;
}
export type Action = AddBonusAction | AssignGroupAction | SendPushAction | UnassignGroupAction;
// ==================== Automation Rule ====================
export interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  trigger: Trigger;
  conditions: ConditionGroup | null; // null means no conditions (always true)
  actions: Action[];
  enabled: boolean;
  clubIds?: string[] | null; // null or empty array means applies to all clubs
  createdAt: number;
  updatedAt: number;
}
