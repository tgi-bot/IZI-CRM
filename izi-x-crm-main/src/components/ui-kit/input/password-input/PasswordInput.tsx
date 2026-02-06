import * as React from 'react';
import { Input } from 'antd';
import type { PasswordProps } from 'antd/es/input';
import { Eye, EyeOff } from 'lucide-react';
import { useIntl } from 'react-intl';

export interface PasswordInputProps extends Omit<PasswordProps, 'iconRender'> {
  isInvalid?: boolean;
}

export function PasswordInput({
  isInvalid,
  status,
  autoComplete,
  ...props
}: PasswordInputProps): React.JSX.Element {
  const intl = useIntl();

  return (
    <Input.Password
      {...props}
      status={status ?? (isInvalid ? 'error' : undefined)}
      autoComplete={autoComplete ?? 'current-password'}
      iconRender={(visible) =>
        visible ? (
          <EyeOff aria-label={intl.formatMessage({ id: 'passwordInput.hidePassword' })} />
        ) : (
          <Eye aria-label={intl.formatMessage({ id: 'passwordInput.showPassword' })} />
        )
      }
    />
  );
}
