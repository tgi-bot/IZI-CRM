import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { TimePicker as AntTimePicker } from 'antd';
import type { TimePickerProps as AntTimePickerProps } from 'antd';
import { handleSelectBlur } from '@/src/components';
import { usePopupContainer } from '@/src/components/ui-kit/overlay/PopupContainerContext';

export type TimePickerProps = Omit<AntTimePickerProps, 'getPopupContainer'>;

export function TimePicker({ onOpenChange, ...props }: TimePickerProps): ReactNode {
  const popupContainer = usePopupContainer();
  // Disallow/ignore getPopupContainer prop: popup container is provided only via context.
  const { getPopupContainer: _ignoredGetPopupContainer, ...restProps } =
    props as unknown as AntTimePickerProps;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      handleSelectBlur(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  return (
    <AntTimePicker
      {...(restProps as AntTimePickerProps)}
      getPopupContainer={popupContainer ?? undefined}
      onOpenChange={handleOpenChange}
    />
  );
}
