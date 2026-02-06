import React, { forwardRef, useContext, useId, useRef, useState } from 'react';
import type { FC, MouseEvent, PointerEvent } from 'react';
import { Edit2, GripVertical, ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/src/components';
import { Media } from '@/src/components';
import { Button } from '@/src/components';
import { DraggingItemContext } from './DraggingItemContext';
import type { StackListItemContentProps, StackListItemProps } from './types';

const StackListItemContent: FC<StackListItemContentProps> = ({
  title,
  description,
  photo,
  showPhoto = true,
  draggable = false,
  showDragHandle = false,
  dragDisabled = false,
  onEdit,
  onDelete,
  actions,
  rightContent,
  dragHandleProps,
  className,
  isDragging = false,
  showLoader = false,
}) => {
  const actionsRef = useRef<HTMLDivElement>(null);

  const isClickOnActions = (e: PointerEvent | MouseEvent): boolean => {
    if (!actionsRef.current) return false;
    const target = e.target as HTMLElement;

    return actionsRef.current.contains(target) || target.closest('button') !== null;
  };

  return (
    <div
      {...dragHandleProps}
      className={cn(
        'group flex items-center gap-4 p-3 rounded-lg border bg-card hover:bg-accent/30 transition-colors',
        draggable && !dragDisabled ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        isDragging && 'opacity-50',
        className
      )}
      onPointerDown={(e) => {
        if (isClickOnActions(e)) {
          e.stopPropagation();

          return;
        }

        dragHandleProps?.onPointerDown?.(e);
      }}
      onMouseDown={(e) => {
        if (isClickOnActions(e)) {
          e.stopPropagation();

          return;
        }

        dragHandleProps?.onMouseDown?.(e);
      }}
    >
      {showDragHandle && (
        <div
          className={cn(
            'flex items-center justify-center transition-colors flex-shrink-0',
            dragDisabled
              ? 'text-muted-foreground/50 cursor-not-allowed'
              : 'text-muted-foreground/50 group-hover:text-muted-foreground'
          )}
        >
          {showLoader ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <GripVertical className="h-5 w-5" />
          )}
        </div>
      )}

      {showPhoto && (
        <div className="flex-shrink-0 w-12 h-12 rounded-md overflow-hidden bg-muted flex items-center justify-center border border-border">
          {photo ? (
            <Media src={photo} alt={title} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
          )}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold truncate text-foreground leading-tight">{title}</h4>
        {description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">{description}</p>
        )}
      </div>

      <div
        ref={actionsRef}
        className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        {actions}
        {onEdit && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onEdit();
            }}
          >
            <Edit2 className="h-4 w-4" />
          </Button>
        )}
        {onDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onDelete();
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
      {rightContent && <div className="flex-shrink-0 ml-4">{rightContent}</div>}
    </div>
  );
};

export const StackListItem = forwardRef<HTMLDivElement, StackListItemProps>(
  (
    {
      className,
      title,
      description,
      photo,
      showPhoto = true,
      draggable = false,
      showDragHandle = false,
      dragDisabled = false,
      onEdit,
      onDelete,
      actions,
      rightContent,
      dragHandleProps,
      id,
      ...props
    },
    ref
  ) => {
    const draggingItemId = useContext(DraggingItemContext);
    const uniqueId = useId();
    const [fakeId] = useState(() => `non-sortable-${uniqueId}`);

    const sortableId = id !== undefined && id !== '' ? id : fakeId;
    const sortableResult = useSortable({
      id: sortableId,
      disabled: id === undefined || id === '',
    });

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortableResult;

    const style =
      id !== undefined && id !== ''
        ? {
            transform: CSS.Transform.toString(transform),
            transition,
            opacity: isDragging ? 0.5 : 1,
          }
        : undefined;

    const sortableProps =
      id !== undefined && id !== ''
        ? {
            ref: setNodeRef,
            style,
          }
        : {
            ref,
          };

    const dragHandlePropsWithListeners =
      id !== undefined && id !== '' && draggable && !dragDisabled
        ? {
            ...dragHandleProps,
            ...attributes,
            ...listeners,
          }
        : dragHandleProps;

    const showLoader =
      dragDisabled &&
      draggingItemId !== null &&
      id !== undefined &&
      String(id) === String(draggingItemId);

    return (
      <div {...sortableProps} {...props}>
        <StackListItemContent
          title={title}
          description={description}
          photo={photo}
          showPhoto={showPhoto}
          draggable={draggable}
          showDragHandle={showDragHandle}
          dragDisabled={dragDisabled}
          onEdit={onEdit}
          onDelete={onDelete}
          actions={actions}
          rightContent={rightContent}
          dragHandleProps={dragHandlePropsWithListeners}
          className={className}
          isDragging={id !== undefined && id !== '' ? isDragging : undefined}
          showLoader={showLoader}
        />
      </div>
    );
  }
);

StackListItem.displayName = 'StackListItem';
