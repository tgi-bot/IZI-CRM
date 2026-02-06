import React, { forwardRef, useCallback, useRef } from 'react';
import type { ComponentPropsWithoutRef, ComponentRef, HTMLAttributes, ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/src/components';
import { Button } from '@/src/components';
import { SnackbarPortalHost } from '@/src/components';
import { PopupContainerProvider } from './PopupContainerContext';

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = forwardRef<
  ComponentRef<typeof DialogPrimitive.Overlay>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, style, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    style={style}
    {...props}
  />
));

DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = forwardRef<
  ComponentRef<typeof DialogPrimitive.Content>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, style, ...props }, forwardedRef) => {
  const contentRef = useRef<ComponentRef<typeof DialogPrimitive.Content> | null>(null);

  const setRefs = useCallback(
    (node: ComponentRef<typeof DialogPrimitive.Content> | null) => {
      contentRef.current = node;

      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const getPopupContainer = useCallback((): HTMLElement => {
    // WHY: AntD popups are portaled to body by default, which breaks inside dialogs/scroll containers.
    // We want all popups inside Dialog to be rendered within DialogContent by default.
    return (contentRef.current as unknown as HTMLElement) ?? document.body;
  }, []);

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setRefs}
        className={cn(
          'fixed inset-0 z-50 m-auto grid h-fit w-full max-w-lg gap-4 border bg-background p-6 shadow-lg sm:rounded-xl',
          className
        )}
        style={style}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          const target = event.target as HTMLElement | null;

          if (target?.closest?.('[data-snackbar-root]')) {
            event.preventDefault();
          }
        }}
        onInteractOutside={(event) => {
          const target = event.target as HTMLElement | null;

          if (target?.closest?.('[data-snackbar-root]')) {
            event.preventDefault();
          }
        }}
        {...props}
      >
        <PopupContainerProvider value={getPopupContainer}>
          <SnackbarPortalHost />
          {children}
        </PopupContainerProvider>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

DialogContent.displayName = DialogPrimitive.Content.displayName;

interface DialogHeaderProps extends HTMLAttributes<HTMLDivElement> {
  showCloseButton?: boolean;
  actions?: ReactNode;
}

const DialogHeader = forwardRef<HTMLDivElement, DialogHeaderProps>(function DialogHeader(
  { className, showCloseButton = true, actions, children, ...props },
  ref
) {
  const hasActions = showCloseButton || actions;

  return (
    <div ref={ref} className={cn('flex items-center justify-between gap-4', className)} {...props}>
      <div className="flex flex-col space-y-1.5 flex-1">{children}</div>
      {hasActions && (
        <div className="flex items-center gap-2 flex-shrink-0">
          {actions}
          {showCloseButton && (
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" tabIndex={-1}>
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </Button>
            </DialogPrimitive.Close>
          )}
        </div>
      )}
    </div>
  );
});

DialogHeader.displayName = 'DialogHeader';

const DialogFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)}
    {...props}
  />
);

DialogFooter.displayName = 'DialogFooter';

const DialogTitle = forwardRef<
  ComponentRef<typeof DialogPrimitive.Title>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-lg font-semibold leading-none tracking-tight', className)}
    {...props}
  />
));

DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = forwardRef<
  ComponentRef<typeof DialogPrimitive.Description>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
    style={{ overflowWrap: 'anywhere' }}
  />
));

DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
