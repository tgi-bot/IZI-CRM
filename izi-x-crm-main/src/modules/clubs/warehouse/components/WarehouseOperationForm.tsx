import React from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import { Button, Field, FieldLabel, FieldContent } from '@/src/components';

interface WarehouseOperationFormProps {
  reason: string;
  setReason: (reason: string) => void;
  submit: () => void;
  isLoading?: boolean;
  submitButtonLabel: string;
  submitButtonIcon?: ReactNode;
  disabled?: boolean;
}

export const WarehouseOperationForm: FC<WarehouseOperationFormProps> = ({
  reason,
  setReason,
  submit,
  isLoading = false,
  submitButtonLabel,
  submitButtonIcon,
  disabled = false,
}) => {
  const intl = useIntl();

  return (
    <div className="flex items-end gap-4">
      <div className="flex-1">
        <Field>
          <FieldLabel>{intl.formatMessage({ id: 'warehouse.operation.reason.label' })}</FieldLabel>
          <FieldContent>
            <Input
              placeholder={intl.formatMessage({ id: 'warehouse.operation.reason.placeholder' })}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={disabled}
            />
          </FieldContent>
        </Field>
      </div>

      <Button
        onClick={submit}
        variant="brand"
        size="default"
        loading={isLoading}
        disabled={disabled}
        className="shrink-0"
      >
        {submitButtonIcon && <span className="mr-2">{submitButtonIcon}</span>}
        {submitButtonLabel}
      </Button>
    </div>
  );
};
