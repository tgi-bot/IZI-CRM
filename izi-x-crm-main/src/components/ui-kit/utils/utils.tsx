import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Handler for Select onOpenChange to fix focus issues after closing dropdown.
 * When Select dropdown closes, it may leave focus on a removed element,
 * causing double-click requirement for Input fields. This handler resets focus.
 */
export function handleSelectBlur(open: boolean): void {
  if (!open) {
    setTimeout(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }, 0);
  }
}
