import { useCallback } from 'react';
import React from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useCurrentUserProfile } from '@/src/core/auth';
import { useStorage } from '@/src/core';
import { useSnackbar } from '@/src/components';
import type { Shift } from '../types';

/** Формат: "03.02.2026 в 10:14:32" */
function formatOperationTime(d: Date = new Date()): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} в ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Hook: when user tries to do a shift-required operation while shift is closed,
 * opens the shift automatically and shows a notification (no confirmation dialog).
 */
export function useRequireShiftOpen() {
  const { clubId } = useCurrentClub();
  const user = useCurrentUserProfile();
  const storage = useStorage();
  const snackbar = useSnackbar();

  const requireShiftOpen = useCallback((): Promise<boolean> => {
    const currentShift = storage.get<Shift | null>(`currentShift_${clubId}`, null);
    if (currentShift?.status === 'open') return Promise.resolve(true);

    if (!clubId) return Promise.resolve(false);

    const shiftStartTime = new Date(Date.now() - 6 * 60 * 60 * 1000 - 17 * 60 * 1000);
    const newShift: Shift = {
      id: `shift-${Date.now()}`,
      clubId,
      status: 'open',
      startTime: shiftStartTime.toISOString(),
      endTime: null,
      adminId: user?.id ?? null,
      adminName: user?.name ?? user?.email ?? 'Администратор',
      createdAt: shiftStartTime.toISOString(),
      updatedAt: new Date().toISOString(),
    };
    storage.set(`currentShift_${clubId}`, newShift);
    window.dispatchEvent(new Event('shiftUpdated'));

    const openTime = formatOperationTime(new Date());
    snackbar.success(
      React.createElement(
        'div',
        { className: 'flex flex-col gap-1' },
        React.createElement('span', { className: 'font-semibold' }, `Кассовая смена открыта ${openTime}.`),
        React.createElement('span', { className: 'text-sm opacity-95' }, 'Все операции будут учитываться в рамках текущей смены.')
      ),
      10000
    );

    return Promise.resolve(true);
  }, [clubId, user?.id, user?.name, user?.email, storage, snackbar]);

  return {
    requireShiftOpen,
    ShiftOpenConfirmDialog: () => null,
  };
}
