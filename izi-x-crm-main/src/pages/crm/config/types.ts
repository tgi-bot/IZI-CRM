import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { AccessKey } from '@/src/core';

export interface PageConfig {
  id: string;
  title: string;
  module: ComponentType;
  /**
   * Declarative access key(s) for config-based gating.
   */
  access?: AccessKey | AccessKey[];
  /**
   * Hide this page unless prototypes are enabled.
   * Useful for pages within a non-prototype section item.
   */
  isPrototype?: boolean;
}
export interface SectionItemConfig {
  title: string;
  icon: LucideIcon;
  isPrototype?: boolean;
  pages: PageConfig[];
}
export interface SectionConfig {
  title: string;
  items: SectionItemConfig[];
}

export interface ShiftStatusPayload {
  isShiftOpen: boolean;
  shiftDurationSeconds: number | null;
  startTime: string | null;
}
