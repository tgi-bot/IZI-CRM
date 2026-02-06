import React from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/src/components';

export interface ShiftClosedBlurOverlayProps {
  /** When false, content is blurred and overlay is shown */
  isShiftOpen: boolean;
  children: React.ReactNode;
  /** Optional min height when blurred (e.g. "min-h-[300px]") */
  minHeightWhenClosed?: string;
  /** Overlay title. Default: "Смена закрыта" */
  overlayTitle?: string;
  /** Overlay description. Default: "Откройте смену, чтобы совершать финансовые операции." */
  overlayDescription?: string;
  className?: string;
  /** Optional className to extend overlay (e.g. "-left-6 -right-6 -bottom-6" for left/right/down) */
  overlayExtendClassName?: string;
}

const DEFAULT_TITLE = 'Смена закрыта';
const DEFAULT_DESCRIPTION =
  'Откройте смену, чтобы совершать финансовые операции.';

/**
 * Wraps content in a blur overlay when shift is closed.
 * Same visual pattern as ShiftDashboardView when shift is closed.
 */
export const ShiftClosedBlurOverlay: React.FC<ShiftClosedBlurOverlayProps> = ({
  isShiftOpen,
  children,
  minHeightWhenClosed = 'min-h-[300px]',
  overlayTitle = DEFAULT_TITLE,
  overlayDescription = DEFAULT_DESCRIPTION,
  className,
  overlayExtendClassName,
}) => {
  if (isShiftOpen) {
    return <>{children}</>;
  }

  return (
    <div className={cn('relative overflow-visible', minHeightWhenClosed, className)}>
      <div className="blur-sm pointer-events-none select-none">
        {children}
      </div>
      <div
        className={cn(
          'absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg z-10',
          overlayExtendClassName
        )}
      >
        <div className="text-center space-y-2 px-6">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold">{overlayTitle}</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            {overlayDescription}
          </p>
        </div>
      </div>
    </div>
  );
};
