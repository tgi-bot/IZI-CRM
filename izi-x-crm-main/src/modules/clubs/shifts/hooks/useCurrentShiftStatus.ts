import { useState, useEffect } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useStorage } from '@/src/core';
import type { Shift } from '../types';

/**
 * Lightweight hook: reads current shift from storage (same key as useShiftDashboard).
 * Use for disabling order/booking when shift is closed and for sidebar badge (Закрыта смена / timer).
 * Updates every second for timer.
 */
export function useCurrentShiftStatus() {
  const { clubId } = useCurrentClub();
  const storage = useStorage();
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [shift, setShift] = useState<Shift | null>(() =>
    clubId ? (storage.get<Shift | null>(`currentShift_${clubId}`, null) as Shift | null) : null
  );

  useEffect(() => {
    if (!clubId) {
      setShift(null);
      return;
    }
    setShift(storage.get<Shift | null>(`currentShift_${clubId}`, null) as Shift | null);
    const handleUpdate = () => {
      setShift(storage.get<Shift | null>(`currentShift_${clubId}`, null) as Shift | null);
    };
    window.addEventListener('shiftUpdated', handleUpdate);
    return () => window.removeEventListener('shiftUpdated', handleUpdate);
  }, [clubId, storage]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const isShiftOpen = shift?.status === 'open';
  const shiftDurationSeconds =
    isShiftOpen && shift?.startTime
      ? Math.floor((currentTime - new Date(shift.startTime).getTime()) / 1000)
      : null;

  return {
    isShiftOpen: isShiftOpen ?? false,
    shiftDurationSeconds,
    startTime: shift?.startTime ?? null,
  };
}

export function formatShiftDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}
