import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { DatePicker as AntDatePicker } from 'antd';
import type { DatePickerProps as AntDatePickerProps } from 'antd';
import { handleSelectBlur } from '@/src/components';
import { usePopupContainer } from '@/src/components/ui-kit/overlay/PopupContainerContext';

export type DatePickerProps = Omit<AntDatePickerProps, 'getPopupContainer'>;

export function DatePicker({ onOpenChange, ...props }: DatePickerProps): ReactNode {
  const popupContainer = usePopupContainer();
  // Disallow/ignore getPopupContainer prop: popup container is provided only via context.
  const { getPopupContainer: _ignoredGetPopupContainer, ...restProps } =
    props as unknown as AntDatePickerProps;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      handleSelectBlur(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  return (
    <AntDatePicker
      {...(restProps as AntDatePickerProps)}
      getPopupContainer={popupContainer ?? undefined}
      onOpenChange={handleOpenChange}
    />
  );
}
