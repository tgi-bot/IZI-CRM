import React, { createContext, useContext } from 'react';

export type GetPopupContainer = () => HTMLElement;

const PopupContainerContext = createContext<GetPopupContainer | null>(null);

export function PopupContainerProvider({
  value,
  children,
}: {
  value: GetPopupContainer;
  children: React.ReactNode;
}): React.ReactNode {
  return <PopupContainerContext.Provider value={value}>{children}</PopupContainerContext.Provider>;
}

export function usePopupContainer(): GetPopupContainer | null {
  return useContext(PopupContainerContext);
}
