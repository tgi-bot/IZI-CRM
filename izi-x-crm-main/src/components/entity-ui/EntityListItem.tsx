import React from 'react';
import type { FC, ReactNode } from 'react';
import { ArrowRight, LucideIcon } from 'lucide-react';
import { cn } from '@/src/components';

interface EntityListItemProps {
  /** Заголовок секции (опционально) */
  title?: string;
  /** Иконка слева от текста */
  icon?: LucideIcon;
  /** Размер иконки */
  iconSize?: number;
  /** Основной текст */
  primaryText: ReactNode;
  /** Вторичный текст */
  secondaryText?: ReactNode;
  /** Контент справа */
  rightContent?: ReactNode;
  /** Обработчик клика */
  onClick?: () => void;
  /** Отключенное состояние */
  disabled?: boolean;
  /** Дополнительные классы */
  className?: string;
}

export const EntityListItem: FC<EntityListItemProps> = ({
  title,
  icon: Icon,
  iconSize = 16,
  primaryText,
  secondaryText,
  rightContent,
  onClick,
  disabled = false,
  className,
}) => {
  const content = (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {Icon && <Icon size={iconSize} className="text-muted-foreground flex-shrink-0" />}
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm text-primary flex items-center gap-1">
            {primaryText}
            {onClick && !disabled && <ArrowRight size={12} className="inline" />}
          </div>
          {secondaryText && (
            <div className="text-xs text-muted-foreground mt-1">{secondaryText}</div>
          )}
        </div>
      </div>
      {rightContent && <div className="text-right ml-4">{rightContent}</div>}
    </div>
  );

  const itemContent = (
    <>
      {!onClick || disabled ? (
        <div
          className={cn(
            'w-full p-3 rounded-lg border bg-muted/30',
            disabled && 'opacity-50 cursor-not-allowed',
            className
          )}
        >
          {content}
        </div>
      ) : (
        <div
          onClick={onClick}
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!disabled) onClick();
            }
          }}
          aria-disabled={disabled}
          className={cn(
            'w-full p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors text-left cursor-pointer',
            disabled && 'opacity-50 cursor-not-allowed',
            className
          )}
        >
          {content}
        </div>
      )}
    </>
  );

  if (title) {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {itemContent}
      </div>
    );
  }

  return itemContent;
};
