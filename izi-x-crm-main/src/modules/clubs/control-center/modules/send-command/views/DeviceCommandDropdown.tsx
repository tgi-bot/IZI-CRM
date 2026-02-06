import React, { useState } from 'react';
import type { FC, MouseEvent } from 'react';
import { useIntl } from 'react-intl';
import type { DropdownProps, MenuProps } from 'antd';
import { Dropdown, Tooltip } from 'antd';
import {
  MoreVertical,
  Lock,
  Unlock,
  Power,
  RotateCw,
  Loader2,
  Wrench,
  Shield,
  ShieldOff,
} from 'lucide-react';
import { DeviceCommand } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { ConfirmDialog } from '@/src/components';
import { useDeviceCommandDropdown } from '../hooks/useDeviceCommandDropdown';

interface DeviceCommandDropdownProps {
  deviceId: string;
  hasActiveSessionOrHold?: boolean;
  onCommandComplete?: () => void;
  onCreateHold?: (deviceId: string) => void;
}

export const DeviceCommandDropdown: FC<DeviceCommandDropdownProps> = ({
  deviceId,
  hasActiveSessionOrHold = false,
  onCommandComplete,
  onCreateHold,
}) => {
  const intl = useIntl();
  const command = useDeviceCommandDropdown({ deviceId, onCommandComplete });
  const [open, setOpen] = useState(false);
  const [confirmDiskProtectionOn, setConfirmDiskProtectionOn] = useState(false);
  const [confirmDiskProtectionOff, setConfirmDiskProtectionOff] = useState(false);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleCommand = async (nextCommand: DeviceCommand, e?: MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    await command.runCommand(nextCommand);
    setOpen(false);
  };

  const handleDiskProtectionOn = async () => {
    await handleCommand(DeviceCommand.DiskProtectionOn);
    setConfirmDiskProtectionOn(false);
  };

  const handleDiskProtectionOff = async () => {
    await handleCommand(DeviceCommand.DiskProtectionOff);
    setConfirmDiskProtectionOff(false);
  };

  const handleOpenChange: DropdownProps['onOpenChange'] = (nextOpen, info) => {
    if (info.source === 'trigger' || nextOpen) {
      setOpen(nextOpen);
    }
  };

  const commandItems = [
    {
      key: 'lock',
      label: t('controlCenter.devices.commands.lock'),
      icon: <Lock size={16} />,
      command: DeviceCommand.Lock,
      loading: command.isCommandLoading(DeviceCommand.Lock),
      disabled: !hasActiveSessionOrHold,
      disabledTooltip: t('controlCenter.devices.commands.lockDisabled'),
    },
    {
      key: 'unlock',
      label: t('controlCenter.devices.commands.unlock'),
      icon: <Unlock size={16} />,
      command: DeviceCommand.Unlock,
      loading: command.isCommandLoading(DeviceCommand.Unlock),
      disabled: !hasActiveSessionOrHold,
      disabledTooltip: t('controlCenter.devices.commands.unlockDisabled'),
    },
    {
      key: 'power_off',
      label: t('controlCenter.devices.commands.powerOff'),
      icon: <Power size={16} />,
      command: DeviceCommand.Off,
      loading: command.isCommandLoading(DeviceCommand.Off),
    },
    {
      key: 'reboot',
      label: t('controlCenter.devices.commands.reboot'),
      icon: <RotateCw size={16} />,
      command: DeviceCommand.Reboot,
      loading: command.isCommandLoading(DeviceCommand.Reboot),
    },
    {
      key: 'diskProtectionOn',
      label: t('controlCenter.devices.commands.diskProtectionOn'),
      icon: <Shield size={16} />,
      command: DeviceCommand.DiskProtectionOn,
      loading: command.isCommandLoading(DeviceCommand.DiskProtectionOn),
    },
    {
      key: 'diskProtectionOff',
      label: t('controlCenter.devices.commands.diskProtectionOff'),
      icon: <ShieldOff size={16} />,
      command: DeviceCommand.DiskProtectionOff,
      loading: command.isCommandLoading(DeviceCommand.DiskProtectionOff),
    },
  ];

  const handleCreateHold = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onCreateHold?.(deviceId);
    setOpen(false);
  };

  const menuItems: MenuProps['items'] = [];

  if (commandItems.length > 0) {
    menuItems.push({
      type: 'group',
      label: t('controlCenter.devices.menu.commands'),
      children: commandItems.map((item) => {
        const isDisabled = item.loading || item.disabled;
        const labelContent = (
          <div className="flex items-center gap-2">
            {item.loading ? <Loader2 size={16} className="animate-spin" /> : item.icon}
            <span>{item.label}</span>
          </div>
        );

        return {
          key: item.key,
          label:
            item.disabled && item.disabledTooltip ? (
              <Tooltip title={item.disabledTooltip} mouseEnterDelay={0}>
                {labelContent}
              </Tooltip>
            ) : (
              labelContent
            ),
          onClick: (e) => {
            if (e.domEvent && 'preventDefault' in e.domEvent) {
              if (item.command === DeviceCommand.DiskProtectionOn) {
                setOpen(false);
                setConfirmDiskProtectionOn(true);
              } else if (item.command === DeviceCommand.DiskProtectionOff) {
                setOpen(false);
                setConfirmDiskProtectionOff(true);
              } else {
                handleCommand(item.command, e.domEvent as MouseEvent);
              }
            }
          },
          disabled: isDisabled,
        };
      }),
    });
  }

  if (onCreateHold) {
    menuItems.push({
      type: 'group',
      label: t('controlCenter.devices.menu.maintenance'),
      children: [
        {
          key: 'createHold',
          label: (
            <div className="flex items-center gap-2">
              <Wrench size={16} />
              <span>{t('controlCenter.holds.modal.actions.create')}</span>
            </div>
          ),
          onClick: (e) => {
            if (e.domEvent && 'preventDefault' in e.domEvent) {
              handleCreateHold(e.domEvent as MouseEvent);
            }
          },
        },
      ],
    });
  }

  return (
    <>
      <Dropdown
        menu={{
          items: menuItems,
        }}
        trigger={['click']}
        onOpenChange={handleOpenChange}
        open={open}
      >
        <a
          onClick={(e) => e.preventDefault()}
          className="cursor-pointer flex items-center justify-center"
        >
          <MoreVertical size={16} />
        </a>
      </Dropdown>

      <ConfirmDialog
        title={t('controlCenter.devices.commands.confirmDiskProtectionOn.title')}
        description={t('controlCenter.devices.commands.confirmDiskProtectionOn.description')}
        isOpen={confirmDiskProtectionOn}
        onClose={() => setConfirmDiskProtectionOn(false)}
        onConfirm={handleDiskProtectionOn}
        isLoading={command.isCommandLoading(DeviceCommand.DiskProtectionOn)}
        confirmVariant="brand"
        icon={Shield}
        mode="confirm"
      />

      <ConfirmDialog
        title={t('controlCenter.devices.commands.confirmDiskProtectionOff.title')}
        description={t('controlCenter.devices.commands.confirmDiskProtectionOff.description')}
        isOpen={confirmDiskProtectionOff}
        onClose={() => setConfirmDiskProtectionOff(false)}
        onConfirm={handleDiskProtectionOff}
        isLoading={command.isCommandLoading(DeviceCommand.DiskProtectionOff)}
        confirmVariant="brand"
        icon={ShieldOff}
        mode="confirm"
      />
    </>
  );
};
