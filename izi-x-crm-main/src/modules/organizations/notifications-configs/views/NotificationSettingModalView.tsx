import React, { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldDescription,
  Select,
} from '@/src/components';
import type { NotificationSetting, NotificationType } from '../types';

interface NotificationSettingModalViewProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    channelId: string;
    clubs: string[];
    notificationTypes: NotificationType[];
  }) => void;
  channels: Array<{ id: string; name: string }>;
  clubs: string[];
  initialData?: NotificationSetting;
}

const NOTIFICATION_TYPE_OPTIONS = [
  { value: 'payment_success', label: 'Успешный платеж' },
  { value: 'payment_failed', label: 'Неудачный платеж' },
  { value: 'new_customer', label: 'Новый клиент' },
  { value: 'system_alert', label: 'Системное уведомление' },
];

export const NotificationSettingModalView: FC<NotificationSettingModalViewProps> = ({
  isOpen,
  onClose,
  onSubmit,
  channels,
  clubs,
  initialData,
}) => {
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const [channelId, setChannelId] = useState(initialData?.channelId || channels[0]?.id || '');
  const [selectedClubs, setSelectedClubs] = useState<string[]>(initialData?.clubs || []);
  const [notificationTypes, setNotificationTypes] = useState<NotificationType[]>(
    initialData?.notificationTypes || []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (initialData) {
        setChannelId(initialData.channelId);
        setSelectedClubs(initialData.clubs || []);
        setNotificationTypes(initialData.notificationTypes || []);
      } else {
        setSelectedClubs([]);
        setNotificationTypes([]);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [initialData]);

  const handleClubsChange = (value: string[]) => {
    // Пустой массив = во всех клубах
    setSelectedClubs(value);
  };

  const handleNotificationTypesChange = (value: NotificationType[]) => {
    // Пустой массив = все типы
    setNotificationTypes(value);
  };

  const getClubsValue = (): string[] => {
    return selectedClubs || [];
  };

  const getNotificationTypesValue = (): NotificationType[] => {
    return notificationTypes || [];
  };

  const handleSave = () => {
    onSubmit({
      channelId,
      clubs: selectedClubs,
      notificationTypes,
    });
  };

  const clubOptions = clubs.map((club) => ({
    value: club,
    label: club,
  }));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <DialogTitle>
            {initialData ? 'Редактировать уведомления' : 'Новые уведомления'}
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="flex-1 overflow-y-auto"
        >
          <div className="px-6 py-4 space-y-6">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="notification-channel">Канал</FieldLabel>
                  <Select
                    showSearch={{ optionFilterProp: 'label' }}
                    id="notification-channel"
                    value={channelId || undefined}
                    onChange={setChannelId}
                    options={channels.map((channel) => ({
                      value: channel.id,
                      label: channel.name,
                    }))}
                    style={{ width: '100%' }}
                  />
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="clubs">Клубы</FieldLabel>
                  <Select
                    id="clubs"
                    mode="multiple"
                    value={getClubsValue()}
                    onChange={handleClubsChange}
                    placeholder="Выберите клубы (оставьте пустым для всех клубов)"
                    options={clubOptions}
                    style={{ width: '100%' }}
                  />
                  <FieldDescription>
                    Оставьте пустым для уведомлений во всех клубах
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="notification-types">Типы уведомлений</FieldLabel>
                  <Select
                    id="notification-types"
                    mode="multiple"
                    value={getNotificationTypesValue()}
                    onChange={handleNotificationTypesChange}
                    placeholder="Выберите типы уведомлений (оставьте пустым для всех типов)"
                    options={NOTIFICATION_TYPE_OPTIONS}
                    style={{ width: '100%' }}
                  />
                  <FieldDescription>Оставьте пустым для всех типов уведомлений</FieldDescription>
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>
          <DialogFooter className="p-6 pt-4 border-t">
            <div className="flex items-center justify-end gap-3 w-full">
              <Button type="button" variant="outline" onClick={onClose}>
                Отмена
              </Button>
              <Button type="submit">{initialData ? 'Сохранить' : 'Добавить'}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
