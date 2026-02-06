import React, { useMemo } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { Wallet, Gift, ArrowUpDown, RotateCcw, Undo2 } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Button } from '@/src/components';
import { RequireAccess, useAccess } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';
import type { FinancialOperationsDropdownType } from '../types';

export interface FinancialOperationsDropdownProps {
  onOpen: (operationType: FinancialOperationsDropdownType) => void;
}

type OperationDef = {
  key: FinancialOperationsDropdownType;
  i18nKey: MessageKey;
  icon: ComponentType<{ size?: number; className?: string }>;
  access: Parameters<typeof RequireAccess>[0]['access'];
  mode?: 'all' | 'any';
};

const OPERATIONS: OperationDef[] = [
  {
    key: 'topUp',
    i18nKey: 'financialOperations.modal.operations.topUp.shortLabel',
    icon: Wallet,
    // NOTE: TopUp permission was moved under club.base in permission ownership.
    access: 'club.base',
  },
  {
    key: 'adjustRealBalance',
    i18nKey: 'financialOperations.modal.operations.adjustRealBalance.shortLabel',
    icon: ArrowUpDown,
    // OR: show action if user can either credit or debit gaming balance.
    access: ['club.finance.op.creditGamingBalance', 'club.finance.op.debitGamingBalance'],
    mode: 'any',
  },
  {
    key: 'creditBonus',
    i18nKey: 'financialOperations.modal.operations.creditBonus.shortLabel',
    icon: Gift,
    access: 'club.finance.op.creditBonusBalance',
  },
  {
    key: 'debitBonus',
    i18nKey: 'financialOperations.modal.operations.debitBonus.shortLabel',
    icon: Gift,
    access: 'club.finance.op.debitBonusBalance',
  },
  {
    key: 'refund',
    i18nKey: 'financialOperations.modal.operations.refund.shortLabel',
    icon: RotateCcw,
    access: 'club.finance.op.refund',
  },
  {
    key: 'refundTransaction',
    i18nKey: 'financialOperations.modal.operations.refundTransaction.shortLabel',
    icon: Undo2,
    access: 'club.finance.op.refund',
  },
];

export function FinancialOperationsDropdown(
  props: FinancialOperationsDropdownProps
): ReactNode | null {
  const intl = useIntl();
  const access = useAccess();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const menuItems: MenuProps['items'] = useMemo(() => {
    return OPERATIONS.filter((op) => {
      return op.mode === 'any' ? access.hasAny(op.access) : access.hasAll(op.access);
    }).map((op) => {
      const Icon = op.icon;

      return {
        key: op.key,
        label: (
          <RequireAccess access={op.access} mode={op.mode ?? 'all'}>
            <div className="flex items-center gap-2">
              <Icon size={16} className="text-muted-foreground" />
              <span>{t(op.i18nKey)}</span>
            </div>
          </RequireAccess>
        ),
        onClick: () => props.onOpen(op.key),
      };
    });
  }, [access, props, t]);

  if (!menuItems || menuItems.length === 0) return null;

  return (
    <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
      <Button variant="brand" size="sm">
        <Wallet className="h-4 w-4 mr-2" />
        {t('financialOperations.title')}
      </Button>
    </Dropdown>
  );
}
