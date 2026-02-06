export type FinancialOperationType =
  | 'topUp'
  | 'adjustRealBalance'
  | 'creditBonus'
  | 'debitBonus'
  | 'refundTransaction';

/** Operation types shown in the dropdown (refund opens separate modal) */
export type FinancialOperationsDropdownType = FinancialOperationType | 'refund';
export interface FinancialOperationTypeOption {
  value: FinancialOperationType;
  label: string;
  description: string;
}
