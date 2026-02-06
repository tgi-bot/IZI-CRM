import { useRef, useCallback } from 'react';
import type { MouseEvent as ReactMouseEvent, RefObject } from 'react';

export function useTimelineDrag(timelineRef: RefObject<HTMLDivElement>) {
  const dragStartRef = useRef<{
    x: number;
    y: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const isDraggingRef = useRef(false);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDraggingRef.current || !dragStartRef.current || !timelineRef.current) return;

      const deltaX = e.clientX - dragStartRef.current.x;
      const deltaY = e.clientY - dragStartRef.current.y;

      timelineRef.current.scrollLeft = dragStartRef.current.scrollLeft - deltaX;
      timelineRef.current.scrollTop = dragStartRef.current.scrollTop - deltaY;
    },
    [timelineRef]
  );

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    dragStartRef.current = null;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, [handleMouseMove]);

  const handleMouseDown = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;

      const target = e.target as HTMLElement;

      if (target.closest('button, a, input, select, textarea')) return;

      if (target.closest('[data-zones-panel]')) return;

      if (!timelineRef.current) return;

      e.preventDefault();
      isDraggingRef.current = true;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        scrollLeft: timelineRef.current.scrollLeft,
        scrollTop: timelineRef.current.scrollTop,
      };

      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [handleMouseMove, handleMouseUp, timelineRef]
  );

  return {
    handleMouseDown,
  };
}
