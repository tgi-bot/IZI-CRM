import { useState, useEffect, useCallback } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useStorage } from '@/src/core';
import type { Shift, ShiftMetrics } from '../types';

const EXAMPLE_SHIFT_COUNT = 22;

function buildExampleShifts(clubId: string): Shift[] {
  const now = Date.now();
  const shifts: Shift[] = [];
  for (let i = 1; i <= EXAMPLE_SHIFT_COUNT; i++) {
    const hoursAgoEnd = 12 * i + (i % 3);
    const hoursAgoStart = hoursAgoEnd + 10;
    const endTime = new Date(now - hoursAgoEnd * 60 * 60 * 1000).toISOString();
    const startTime = new Date(now - hoursAgoStart * 60 * 60 * 1000).toISOString();
    const is21 = i === 21;
    const is22 = i === 22;
    shifts.push({
      id: `shift-example-${i}`,
      clubId: clubId || '',
      status: 'closed',
      startTime,
      endTime,
      adminId: i % 2 ? 'admin-1' : 'admin-2',
      adminName: i % 2 ? 'Иван Иванов' : 'Петр Петров',
      createdAt: startTime,
      updatedAt: endTime,
      ...(is21 && { comment: 'Всё сдано, касса пересчитана. Инкассация проведена.' }),
      ...(is22 && { comment: 'Небольшая недостача по наличным 150 ₽, зафиксирована в комментарии.' }),
    });
  }
  return shifts;
}

/**
 * Hook for shift history data
 */
export function useShiftHistory() {
  const { clubId } = useCurrentClub();
  const storage = useStorage();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadShifts = useCallback(() => {
    const currentShift = storage.get<Shift | null>(`currentShift_${clubId}`, null);
    const closedShifts = storage.get<Shift[]>(`closedShifts_${clubId}`, []);
    const exampleShifts = buildExampleShifts(clubId ?? '');

    const allShifts: Shift[] = [];
    if (currentShift && currentShift.status === 'open') {
      allShifts.push(currentShift);
    }
    allShifts.push(...closedShifts);

    const existingIds = new Set(allShifts.map((s) => s.id));
    exampleShifts.forEach((example) => {
      if (!existingIds.has(example.id)) {
        allShifts.push(example);
      }
    });

    const sortedShifts = [...allShifts].sort((a, b) => {
      if (a.status === 'open' && b.status !== 'open') return -1;
      if (a.status !== 'open' && b.status === 'open') return 1;
      if (a.status === 'open' && b.status === 'open') return 0;
      const aEnd = a.endTime ? new Date(a.endTime).getTime() : 0;
      const bEnd = b.endTime ? new Date(b.endTime).getTime() : 0;
      return bEnd - aEnd;
    });

    return sortedShifts;
  }, [clubId, storage]);

  useEffect(() => {
    setLoading(true);
    try {
      setShifts(loadShifts());
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load shifts'));
    } finally {
      setLoading(false);
    }
  }, [clubId, loadShifts]);

  useEffect(() => {
    const handleCustomStorageChange = () => setShifts(loadShifts());
    handleCustomStorageChange();
    window.addEventListener('shiftUpdated', handleCustomStorageChange);
    return () => window.removeEventListener('shiftUpdated', handleCustomStorageChange);
  }, [loadShifts]);

  return {
    shifts,
    loading,
    error,
    refetch: () => {
      window.dispatchEvent(new Event('shiftUpdated'));
    },
  };
}
