import * as React from 'react';
import { Input } from 'antd';
import type { InputProps } from 'antd';

export interface EmailInputProps extends Omit<InputProps, 'type'> {
  isInvalid?: boolean;
}

export function EmailInput({ isInvalid, status, ...props }: EmailInputProps): React.JSX.Element {
  return (
    <Input
      {...props}
      type="email"
      status={status ?? (isInvalid ? 'error' : undefined)}
      autoComplete={props.autoComplete ?? 'email'}
    />
  );
}
