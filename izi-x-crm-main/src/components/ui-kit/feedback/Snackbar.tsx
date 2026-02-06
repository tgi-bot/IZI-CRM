import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { FC, ReactNode } from 'react';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { cva } from 'class-variance-authority';
import { X, CheckCircle2, XCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/src/components';

const snackbarVariants = cva(
  'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg transition-all duration-300 w-[420px]',
  {
    variants: {
      variant: {
        default: 'bg-background text-foreground border-border',
        success: 'border-emerald-500/50 bg-emerald-500/80 text-white dark:border-emerald-500',
        error: 'border-destructive/50 bg-destructive/80 text-white dark:border-destructive',
        warning: 'border-amber-500/50 bg-amber-500/80 text-white dark:border-amber-500',
        info: 'border-indigo-500/50 bg-indigo-500/80 text-white dark:border-indigo-500',
      },
      visible: {
        true: 'opacity-100 translate-y-0',
        false: 'opacity-0 translate-y-2 pointer-events-none',
      },
    },
    defaultVariants: {
      variant: 'default',
      visible: true,
    },
  }
);

const iconVariants = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
  default: Info,
};

interface SnackbarItem {
  id: string;
  variant: 'default' | 'success' | 'error' | 'warning' | 'info';
  message: ReactNode;
  position: 'bottom-right';
  open: boolean;
  onClose?: () => void;
  autoHideDuration?: number;
  action?: ReactNode;
}

interface SnackbarContextValue {
  addSnackbar: (snackbar: Omit<SnackbarItem, 'id'>) => string;
  updateSnackbar: (id: string, snackbar: Partial<Omit<SnackbarItem, 'id'>>) => void;
  removeSnackbar: (id: string) => void;
  snackbars: SnackbarItem[];
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

interface SnackbarPortalContextValue {
  registerPortalContainer: (container: HTMLElement) => () => void;
}

const SnackbarPortalContext = createContext<SnackbarPortalContextValue | null>(null);

export function useSnackbar() {
  const context = useContext(SnackbarContext);

  // NOTE: `SnackbarContext` value changes whenever snackbar list changes.
  // Keep callbacks stable by depending on stable method refs, not on the whole `context` object.
  const addSnackbar = context?.addSnackbar;
  const updateSnackbar = context?.updateSnackbar;
  const removeSnackbar = context?.removeSnackbar;
  const snackbars = context?.snackbars ?? [];

  const show = useCallback(
    (variant: SnackbarItem['variant'], message: ReactNode, duration?: number) => {
      if (!addSnackbar) {
        // No global fallback by design.
        throw new Error('useSnackbar must be used within <SnackbarProvider />');
      }

      return addSnackbar({
        variant,
        message,
        position: 'bottom-right',
        open: true,
        autoHideDuration: duration ?? 5000,
      });
    },
    [addSnackbar]
  );

  const success = useCallback(
    (message: ReactNode, duration?: number) => show('success', message, duration),
    [show]
  );
  const error = useCallback(
    (message: ReactNode, duration?: number) => show('error', message, duration),
    [show]
  );
  const warning = useCallback(
    (message: ReactNode, duration?: number) => show('warning', message, duration),
    [show]
  );
  const info = useCallback(
    (message: ReactNode, duration?: number) => show('info', message, duration),
    [show]
  );

  return useMemo(
    () => ({
      show,
      success,
      error,
      warning,
      info,
      // Low-level API (sometimes useful for controlled snackbars)
      addSnackbar,
      updateSnackbar,
      removeSnackbar,
      snackbars,
    }),
    [addSnackbar, error, info, removeSnackbar, show, snackbars, success, updateSnackbar, warning]
  );
}

const SnackbarProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [snackbars, setSnackbars] = useState<SnackbarItem[]>([]);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const portalContainersRef = useRef<HTMLElement[]>([]);

  const addSnackbar = useCallback((snackbar: Omit<SnackbarItem, 'id'>) => {
    const id = `snackbar-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    setSnackbars((prev) => [...prev, { ...snackbar, id }]);

    return id;
  }, []);

  const updateSnackbar = useCallback((id: string, updates: Partial<Omit<SnackbarItem, 'id'>>) => {
    setSnackbars((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  }, []);

  const removeSnackbar = useCallback((id: string) => {
    setSnackbars((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const value = useMemo(
    () => ({ addSnackbar, updateSnackbar, removeSnackbar, snackbars }),
    [addSnackbar, updateSnackbar, removeSnackbar, snackbars]
  );

  const openSnackbars = useMemo(() => snackbars.filter((s) => s.open), [snackbars]);
  const registerPortalContainer = useCallback((container: HTMLElement) => {
    portalContainersRef.current = [...portalContainersRef.current, container];
    setPortalContainer(container);

    return () => {
      portalContainersRef.current = portalContainersRef.current.filter(
        (item) => item !== container
      );
      setPortalContainer(
        portalContainersRef.current[portalContainersRef.current.length - 1] ?? null
      );
    };
  }, []);

  const portalTarget = portalContainer ?? (typeof document !== 'undefined' ? document.body : null);

  return (
    <SnackbarContext.Provider value={value}>
      <SnackbarPortalContext.Provider value={{ registerPortalContainer }}>
        {children}
        {openSnackbars.length > 0 &&
          portalTarget &&
          createPortal(
            <div className="fixed inset-0 z-[9999] pointer-events-none" data-snackbar-root>
              <div className="absolute bottom-4 right-4 flex flex-col pointer-events-auto">
                {openSnackbars.map((item) => (
                  <SnackbarItemComponent key={item.id} item={item} onRemove={removeSnackbar} />
                ))}
              </div>
            </div>,
            portalTarget
          )}
      </SnackbarPortalContext.Provider>
    </SnackbarContext.Provider>
  );
};

interface SnackbarItemComponentProps {
  item: SnackbarItem;
  onRemove: (id: string) => void;
}

const SnackbarItemComponent: FC<SnackbarItemComponentProps> = ({ item, onRemove }) => {
  const [visible, setVisible] = useState(item.open);
  const Icon = iconVariants[item.variant] || Info;

  useEffect(() => {
    setVisible(item.open);
  }, [item.open]);

  useEffect(() => {
    if (visible && item.autoHideDuration !== undefined && item.autoHideDuration > 0) {
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(() => {
          onRemove(item.id);
          item.onClose?.();
        }, 300);
      }, item.autoHideDuration);

      return () => clearTimeout(timer);
    }
  }, [visible, item, onRemove]);

  if (!item.open && !visible) return null;

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      onRemove(item.id);
      item.onClose?.();
    }, 300);
  };

  return (
    <div className={cn(snackbarVariants({ variant: item.variant, visible }), 'mb-2 last:mb-0')}>
      <Icon className={cn('h-5 w-5 shrink-0', item.variant !== 'default' && 'text-white')} />
      <div className="flex-1 min-w-0">
        <div className="font-medium leading-relaxed">{item.message}</div>
      </div>
      {item.action}
      <button
        onClick={handleClose}
        className="ml-2 shrink-0 rounded-md p-1 text-current opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export interface SnackbarProps {
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
  message: ReactNode;
  open?: boolean;
  onClose?: () => void;
  autoHideDuration?: number;
  action?: ReactNode;
}

const Snackbar: FC<SnackbarProps> = ({
  variant = 'default',
  message,
  open = true,
  onClose,
  autoHideDuration,
  action,
}) => {
  const context = useContext(SnackbarContext);
  const snackbarIdRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!context) return;

    if (open) {
      if (!snackbarIdRef.current) {
        snackbarIdRef.current = context.addSnackbar({
          variant,
          message,
          position: 'bottom-right',
          open,
          onClose,
          autoHideDuration,
          action,
        });
      } else {
        context.updateSnackbar(snackbarIdRef.current, {
          variant,
          message,
          position: 'bottom-right',
          open,
          onClose,
          autoHideDuration,
          action,
        });
      }
    } else if (snackbarIdRef.current) {
      context.removeSnackbar(snackbarIdRef.current);
      snackbarIdRef.current = null;
    }
  }, [open, variant, message, onClose, autoHideDuration, action, context]);

  useEffect(() => {
    return () => {
      if (snackbarIdRef.current && context) {
        context.removeSnackbar(snackbarIdRef.current);
      }
    };
  }, [context]);

  return null;
};

const SnackbarPortalHost: FC = () => {
  const context = useContext(SnackbarPortalContext);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!context || !hostRef.current) return;

    return context.registerPortalContainer(hostRef.current);
  }, [context]);

  return <div ref={hostRef} className="contents" data-snackbar-portal-host />;
};

export { Snackbar, SnackbarProvider, SnackbarPortalHost, snackbarVariants };
