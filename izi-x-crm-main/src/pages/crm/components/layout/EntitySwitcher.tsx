import React, { useEffect, useState } from 'react';
import type { FC } from 'react';
import { ChevronDown, Plus, Loader2 } from 'lucide-react';
import { useTheme } from '@/src/core';
import { useSidebar } from '../sidebar';
import { cn } from '@/src/components';
import logoShort from '@/src/assets/icons/logo-short.svg';
import logoShortBlack from '@/src/assets/icons/logo-short-black.svg';
import { Button } from '@/src/components';
import { Dropdown } from 'antd';
import { useIntl } from 'react-intl';

export interface EntitySwitcherItem {
  id: string;
  name: string;
}
export interface EntitySwitcherProps {
  items: EntitySwitcherItem[];
  selectedItemId: string;
  onSelect: (id: string) => void;
  placeholder?: string;
  className?: string;
  showAddOrganization?: boolean;
  onAddOrganization?: () => void;
}
export const EntitySwitcher: FC<EntitySwitcherProps> = ({
  items,
  selectedItemId,
  onSelect,
  placeholder,
  className,
  showAddOrganization = false,
  onAddOrganization,
}) => {
  const intl = useIntl();
  const { isLightTheme } = useTheme();
  const { sidebarCollapsed } = useSidebar();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [pendingSelectedItemId, setPendingSelectedItemId] = useState<string | null>(null);

  const selectedItem = items.find((item) => item.id === selectedItemId);

  const isOpen = !sidebarCollapsed;

  useEffect(() => {
    if (sidebarCollapsed) {
      setIsDropdownOpen(false);
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (pendingSelectedItemId && pendingSelectedItemId === selectedItemId) {
      setPendingSelectedItemId(null);
    }
  }, [pendingSelectedItemId, selectedItemId]);

  if (items.length === 0) {
    return null;
  }

  const menuItems = items.map((item) => {
    const isSelected = item.id === selectedItemId;

    return {
      key: item.id,
      label: (
        <div className="flex items-center gap-3 px-2">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-secondary flex items-center justify-center">
              <img
                src={isLightTheme ? logoShortBlack : logoShort}
                alt={item.name}
                className="w-4 h-4 object-contain"
              />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p
              className={cn(
                'text-sm font-semibold truncate text-start',
                isSelected ? 'text-foreground' : 'text-foreground'
              )}
            >
              {item.name}
            </p>
          </div>
        </div>
      ),
      className: cn(
        'rounded-xl transition-all',
        isSelected
          ? 'bg-brand/10 border border-brand/20'
          : 'hover:bg-accent border border-transparent'
      ),
      onClick: () => {
        setPendingSelectedItemId(item.id);
        onSelect(item.id);
        setIsDropdownOpen(false);
      },
    };
  });

  return (
    <div
      className={cn(
        'px-4 mt-6 transition-all duration-300',
        isOpen ? 'opacity-100' : 'opacity-0 lg:opacity-100',
        className
      )}
    >
      <Dropdown
        menu={{ items: menuItems }}
        open={isDropdownOpen}
        onOpenChange={setIsDropdownOpen}
        trigger={['click']}
        placement={isOpen ? 'bottomLeft' : 'bottomRight'}
        popupRender={(menu) => (
          <div className="p-2 bg-popover border border-border rounded-xl [&_.ant-dropdown-menu]:max-h-none">
            <div className="max-h-64 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pr-1 min-h-0">
              {menu}
            </div>
            {showAddOrganization && onAddOrganization && (
              <div className="pt-2 mt-2 border-t border-border">
                <Button
                  variant="brand"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onAddOrganization();
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {intl.formatMessage({ id: 'sidebar.addOrganization' })}
                </Button>
              </div>
            )}
          </div>
        )}
      >
        <Button
          variant="ghost"
          className={cn(
            'w-full h-auto rounded-2xl border transition-all text-left group flex items-center gap-3',
            isOpen
              ? 'px-3 py-2.5 bg-secondary border-border hover:border-brand/50'
              : 'justify-center border-transparent p-0'
          )}
        >
          <div
            className={cn(
              'rounded-xl flex items-center justify-center overflow-hidden',
              isOpen ? 'w-8 h-8 transition-all' : 'w-11 h-11'
            )}
          >
            <div className="w-full h-full bg-secondary flex items-center justify-center">
              <img
                src={isLightTheme ? logoShortBlack : logoShort}
                alt="Item"
                className={cn('object-contain', isOpen ? 'w-4 h-4' : 'w-6 h-6')}
              />
            </div>
          </div>

          {isOpen && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-foreground text-start leading-tight">
                  {selectedItem?.name || placeholder || 'Выберите...'}
                </p>
              </div>
              {pendingSelectedItemId !== null ? (
                <Loader2 size={14} className="text-muted-foreground animate-spin" />
              ) : (
                <ChevronDown
                  size={14}
                  className={cn(
                    'text-muted-foreground transition-transform duration-300',
                    isDropdownOpen ? 'rotate-180' : ''
                  )}
                />
              )}
            </>
          )}
        </Button>
      </Dropdown>
    </div>
  );
};
