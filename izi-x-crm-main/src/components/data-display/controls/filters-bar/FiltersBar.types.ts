import type { ReactNode } from 'react';

export interface FiltersBarItem {
  key?: string;
  width?: number | 'auto';
  isActive?: boolean;
  className?: string;
  label?: ReactNode;
  element: ReactNode;
}
export interface FiltersBarConfig {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    debounceMs?: number;
    width?: number;
  };
  filters: FiltersBarItem[];
  onReset?: () => void;
  actions?: ReactNode;
  className?: string;
  variant?: 'default' | 'reversed';
  debounceMs?: number;
}
