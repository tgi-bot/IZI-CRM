import { PlusCircle, ArrowUpCircle, RefreshCw, History } from 'lucide-react';
import { WarehouseOperationType } from '@graphql/generated/graphql';
import type { LucideIcon } from 'lucide-react';

export function getOperationIcon(type: WarehouseOperationType): LucideIcon {
  switch (type) {
    case WarehouseOperationType.Receipt:
      return PlusCircle;
    case WarehouseOperationType.WriteOff:
      return ArrowUpCircle;
    case WarehouseOperationType.Inventory:
      return RefreshCw;
    default:
      return History;
  }
}

export function getOperationColor(type: WarehouseOperationType): string {
  switch (type) {
    case WarehouseOperationType.Receipt:
      return 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400';
    case WarehouseOperationType.WriteOff:
      return 'bg-rose-500/10 text-rose-500 dark:text-rose-400';
    case WarehouseOperationType.Inventory:
      return 'bg-blue-500/10 text-blue-500 dark:text-blue-400';
    default:
      return 'bg-blue-500/10 text-blue-500 dark:text-blue-400';
  }
}
