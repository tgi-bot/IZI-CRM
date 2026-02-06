import type { HTMLAttributes, MouseEvent, PointerEvent, ReactNode } from 'react';

export interface StackListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  items?: Array<{ id: string; [key: string]: unknown }>;
  onReorder?: (items: Array<{ id: string; [key: string]: unknown }>) => void;
  onReorderWithIndexes?: (fromIndex: number, toIndex: number) => void;
  itemIdKey?: string;
  disabled?: boolean;
}

export interface StackListItemProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  photo?: string;
  showPhoto?: boolean;
  draggable?: boolean;
  showDragHandle?: boolean;
  dragDisabled?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  actions?: ReactNode;
  rightContent?: ReactNode;
  dragHandleProps?: HTMLAttributes<HTMLElement>;
  id?: string;
}

export type StackListItemContentProps = {
  title: string;
  description?: string;
  photo?: string;
  showPhoto?: boolean;
  draggable?: boolean;
  showDragHandle?: boolean;
  dragDisabled?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  actions?: ReactNode;
  rightContent?: ReactNode;
  dragHandleProps?: HTMLAttributes<HTMLElement>;
  className?: string;
  isDragging?: boolean;
  showLoader?: boolean;
  onPointerDown?: (e: PointerEvent | MouseEvent) => void;
  onMouseDown?: (e: MouseEvent) => void;
};
