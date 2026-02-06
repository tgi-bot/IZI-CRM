import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  KeyboardSensor,
  Modifier,
  PointerSensor,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { cn } from '@/src/components';
import { DraggingItemContext } from './DraggingItemContext';
import type { StackListProps } from './types';

const restrictToVerticalAxis: Modifier = ({ transform }) => {
  return {
    ...transform,
    x: 0,
  };
};

export const StackList = forwardRef<HTMLDivElement, StackListProps>(
  (
    {
      className,
      children,
      items,
      onReorder,
      onReorderWithIndexes,
      itemIdKey = 'id',
      disabled = false,
      ...props
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
    const draggingItemIdRef = useRef<string | null>(null);
    const sensors = useSensors(
      useSensor(PointerSensor, {
        activationConstraint: {
          distance: 2,
        },
      }),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      })
    );

    // Keep ref in sync with state.
    useEffect(() => {
      draggingItemIdRef.current = draggingItemId;
    }, [draggingItemId]);

    // Track previous disabled to reset dragging only after operation finishes.
    const prevDisabledRef = useRef(disabled);

    useEffect(() => {
      const prevDisabled = prevDisabledRef.current;

      if (prevDisabled === true && disabled === false && draggingItemId) {
        setDraggingItemId(null);
        draggingItemIdRef.current = null;
      }

      prevDisabledRef.current = disabled;
    }, [disabled, draggingItemId]);

    function handleDragStart(event: DragStartEvent) {
      if (disabled) return;
      const itemId = String(event.active.id);

      setDraggingItemId(itemId);
      draggingItemIdRef.current = itemId;
    }

    function handleDragCancel() {
      setDraggingItemId(null);
      draggingItemIdRef.current = null;
    }

    function handleDragEnd(event: DragEndEvent) {
      // We intentionally don't reset draggingItemId here so loader can be shown while mutation runs.
      if (!items || !Array.isArray(items) || disabled) return;

      const { active, over } = event;

      if (over && active.id !== over.id) {
        const activeItem = items.find((item) => String(item[itemIdKey]) === String(active.id));
        const overItem = items.find((item) => String(item[itemIdKey]) === String(over.id));

        if (!activeItem || !overItem) return;

        const oldIndex = items.findIndex((item) => String(item[itemIdKey]) === String(active.id));
        const newIndex = items.findIndex((item) => String(item[itemIdKey]) === String(over.id));

        if (oldIndex !== -1 && newIndex !== -1) {
          if (onReorderWithIndexes) {
            onReorderWithIndexes(oldIndex, newIndex);
          } else if (onReorder) {
            const newItems = [...items];
            const [removed] = newItems.splice(oldIndex, 1);

            newItems.splice(newIndex, 0, removed);
            onReorder(newItems);
          }
        }
      } else {
        setDraggingItemId(null);
        draggingItemIdRef.current = null;
      }
    }

    const shouldRenderDnd = !!(
      items &&
      Array.isArray(items) &&
      (onReorder || onReorderWithIndexes)
    );
    const sortableItems =
      items && Array.isArray(items) ? items.map((item) => String(item[itemIdKey])) : [];

    const contextValue = useMemo(() => draggingItemId, [draggingItemId]);

    const content = (
      <div
        ref={(node) => {
          containerRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        className={cn('flex flex-col gap-2 w-full pb-4', className)}
        {...props}
      >
        {children}
      </div>
    );

    if (shouldRenderDnd) {
      return (
        <DraggingItemContext.Provider value={contextValue}>
          {disabled ? (
            content
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={rectIntersection}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              modifiers={[restrictToVerticalAxis]}
              autoScroll={false}
            >
              <SortableContext items={sortableItems} strategy={verticalListSortingStrategy}>
                {content}
              </SortableContext>
            </DndContext>
          )}
        </DraggingItemContext.Provider>
      );
    }

    return content;
  }
);

StackList.displayName = 'StackList';
