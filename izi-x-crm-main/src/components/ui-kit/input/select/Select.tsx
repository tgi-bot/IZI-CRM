import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { Select as AntSelect } from 'antd';
import type { SelectProps as AntSelectProps } from 'antd';
import { handleSelectBlur } from '@/src/components';
import { usePopupContainer } from '@/src/components/ui-kit/overlay/PopupContainerContext';

export type SelectProps = Omit<AntSelectProps, 'getPopupContainer' | 'onDropdownVisibleChange'> & {
  /**
   * Alias for open/close changes (similar to our Dialog API).
   * Under the hood it is wired to AntD's `onOpenChange`.
   */
  onOpenChange?: (open: boolean) => void;
};

export function Select({ onOpenChange, ...props }: SelectProps): ReactNode {
  const popupContainer = usePopupContainer();
  // Disallow/ignore getPopupContainer prop: popup container is provided only via context.
  const { getPopupContainer: _ignoredGetPopupContainer, ...restProps } = props as AntSelectProps;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      handleSelectBlur(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  return (
    <AntSelect
      {...restProps}
      getPopupContainer={popupContainer ?? undefined}
      onOpenChange={handleOpenChange}
    />
  );
}
