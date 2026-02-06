import React, { useEffect, useMemo, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { CreditCard, Database, ShoppingBag, Terminal, User } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import type { MockAuditLog } from '../mocks';
import { AuditLogView } from './AuditLogView';

interface EntityChip {
  type: string;
  id?: string;
  label: string;
  icon: ReactNode;
  clickable?: boolean;
  name?: string;
}

export interface AuditLogDetailsModalProps {
  isOpen: boolean;
  auditLog: MockAuditLog | null;
  onClose: () => void;
}
export const AuditLogDetailsModal: FC<AuditLogDetailsModalProps> = ({
  isOpen,
  auditLog,
  onClose,
}) => {
  const { push } = useNavStack();
  const [activeTab, setActiveTab] = useState<'overview' | 'technical'>('overview');

  useEffect(() => {
    if (isOpen) setActiveTab('overview');
  }, [isOpen, auditLog?.id]);

  const handleEntityClick = (entity: EntityChip) => {
    if (!entity.id || typeof entity.id !== 'string') return;

    switch (entity.type) {
      case 'device':
        push(EntityType.DEVICE, { id: entity.id });
        break;
      case 'zone':
        push(EntityType.ZONE, { id: entity.id });
        break;
      case 'player':
        push(EntityType.PLAYER, { id: entity.id });
        break;
      case 'order':
        push(EntityType.ORDER, { id: entity.id });
        break;
      case 'session':
        push(EntityType.SESSION, { id: entity.id });
        break;
      case 'transaction':
        push(EntityType.TRANSACTION, { id: entity.id });
        break;
      case 'product':
        push(EntityType.PRODUCT, { id: entity.id });
        break;
      case 'tariff':
        push(EntityType.CLUB_TARIFF, { id: entity.id });
        break;
      case 'combo':
        push(EntityType.COMBO, { id: entity.id });
        break;
      case 'playerTariff':
        push(EntityType.PLAYER_TARIFF, { id: entity.id });
        break;
      case 'playerProduct':
        push(EntityType.PLAYER_PRODUCT, { id: entity.id });
        break;
      case 'playerCombo':
        push(EntityType.PLAYER_COMBO, { id: entity.id });
        break;
      case 'playerProductOrder':
        push(EntityType.PRODUCT_ORDER, { id: entity.id });
        break;
      case 'promoCodeActivation':
        push(EntityType.PROMO_CODE_ACTIVATION, { id: entity.id });
        break;
      case 'user':
      case 'org':
      case 'role':
      default:
        break;
    }
  };

  const entities = useMemo((): EntityChip[] => {
    if (!auditLog) return [];
    const result: EntityChip[] = [];

    // Lightweight: keep same extraction logic as before (mock-driven).
    const inputParams = auditLog.details?.inputParams ?? null;

    if (!inputParams) return result;

    if ('deviceId' in inputParams && typeof inputParams.deviceId === 'string') {
      result.push({
        label: 'Девайс',
        id: inputParams.deviceId,
        type: 'device',
        icon: <Terminal size={14} />,
        clickable: true,
      });
    }

    if ('zoneId' in inputParams && typeof inputParams.zoneId === 'string') {
      result.push({
        label: 'Зона',
        id: inputParams.zoneId,
        type: 'zone',
        icon: <Database size={14} />,
        clickable: true,
      });
    }

    if ('playerId' in inputParams && typeof inputParams.playerId === 'string') {
      result.push({
        label: 'Клиент',
        id: inputParams.playerId,
        type: 'player',
        icon: <User size={14} />,
        clickable: true,
      });
    }

    if ('orderId' in inputParams && typeof inputParams.orderId === 'string') {
      result.push({
        label: 'Заказ',
        id: inputParams.orderId,
        type: 'order',
        icon: <ShoppingBag size={14} />,
        clickable: true,
      });
    }

    if ('transactionId' in inputParams && typeof inputParams.transactionId === 'string') {
      result.push({
        label: 'Транзакция',
        id: inputParams.transactionId,
        type: 'transaction',
        icon: <CreditCard size={14} />,
        clickable: true,
      });
    }

    return result;
  }, [auditLog]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Аудит лог</DialogTitle>
          <DialogDescription>Детали операции</DialogDescription>
        </DialogHeader>

        {auditLog ? (
          <AuditLogView
            log={auditLog}
            activeTab={activeTab}
            entities={entities}
            onTabChange={setActiveTab}
            onEntityClick={handleEntityClick}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
