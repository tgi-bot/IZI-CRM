import React, { useRef, useState } from 'react';
import type { FC } from 'react';
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldContent,
  Button,
  Card,
  NumberInput,
} from '@/src/components';
import { Snackbar } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { Loader2 } from 'lucide-react';
import { useMaxDeliveryTime } from './hooks/useMaxDeliveryTime';

/**
 * Settings module
 * Displays and manages settings for clubs.
 * Uses PageContent for page layout.
 */
export const Settings: FC = () => {
  const { maxDeliveryTimeMinutes, saveToStorage } = useMaxDeliveryTime();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const saveAttemptRef = useRef(0);
  const [localValue, setLocalValue] = useState<number | undefined>(maxDeliveryTimeMinutes);

  const handleChange = (value: number | undefined) => {
    setLocalValue(value);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    saveAttemptRef.current += 1;
    const currentAttempt = saveAttemptRef.current;

    try {
      await saveToStorage(localValue);
      if (currentAttempt === saveAttemptRef.current) {
        setSuccess('Настройки сохранены');
        setIsLoading(false);
      }
    } catch {
      if (currentAttempt === saveAttemptRef.current) {
        setError('Ошибка при сохранении настроек');
        setIsLoading(false);
      }
    }
  };

  return (
    <PageContent>
      <Card className="p-6">
        <Field>
          <FieldLabel>Максимальное время выдачи (минуты)</FieldLabel>
          <FieldDescription>
            Установите максимальное время выдачи заказа в минутах. Если заказ не будет выдан в
            течение этого времени, он будет помечен как просроченный.
          </FieldDescription>
          <FieldContent>
            <NumberInput
              value={localValue}
              onChange={handleChange}
              placeholder="Введите время в минутах"
              min={0}
              controls={false}
              style={{ maxWidth: '20rem' }}
            />
          </FieldContent>
        </Field>

        <div className="mt-6 flex gap-2">
          <Button
            onClick={handleSave}
            disabled={isLoading || localValue === maxDeliveryTimeMinutes}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Сохранение...
              </>
            ) : (
              'Сохранить'
            )}
          </Button>
        </div>
      </Card>

      {error && <Snackbar variant="error" message={error} onClose={() => setError(null)} />}

      {success && <Snackbar variant="success" message={success} onClose={() => setSuccess(null)} />}
    </PageContent>
  );
};
