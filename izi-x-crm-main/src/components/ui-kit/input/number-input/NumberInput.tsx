import * as React from 'react';
import type { CSSProperties } from 'react';
import { InputNumber } from 'antd';
import { cn } from '@/src/components';
import { useIntl } from 'react-intl';

interface SingleModeProps {
  mode?: 'single';
  value?: number;
  onChange?: (value: number | undefined) => void;
  minValue?: never;
  maxValue?: never;
  onMinChange?: never;
  onMaxChange?: never;
  minPlaceholder?: never;
  maxPlaceholder?: never;
}

interface RangeModeProps {
  mode: 'range';
  value?: never;
  onChange?: never;
  minValue?: number;
  maxValue?: number;
  onMinChange?: (value: number | undefined) => void;
  onMaxChange?: (value: number | undefined) => void;
  minPlaceholder?: string;
  maxPlaceholder?: string;
}

export interface NumberInputProps {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  status?: 'error' | 'warning';
  className?: string;
  placeholder?: string;
  controls?: boolean;
  style?: CSSProperties;
  onBlur?: () => void;
  id?: string;
}
export type NumberInputPropsUnion = NumberInputProps & (SingleModeProps | RangeModeProps);

export function NumberInput({
  mode = 'single',
  value,
  onChange,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  minPlaceholder,
  maxPlaceholder,
  min,
  max,
  step = 1,
  disabled,
  status,
  className,
  placeholder,
  controls,
  style,
  onBlur,
  id,
}: NumberInputPropsUnion) {
  const intl = useIntl();

  if (mode === 'range') {
    const handleMinChange = (val: number | null) => {
      onMinChange?.(val ?? undefined);
    };

    const handleMaxChange = (val: number | null) => {
      onMaxChange?.(val ?? undefined);
    };

    return (
      <div className={cn('flex items-center gap-2', className)}>
        <InputNumber
          mode="spinner"
          value={minValue ?? null}
          onChange={handleMinChange}
          onBlur={onBlur}
          placeholder={minPlaceholder || intl.formatMessage({ id: 'formFields.from' })}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          status={status}
          controls={false}
          style={{ width: 90, ...style }}
        />
        <span className="text-muted-foreground text-sm">—</span>
        <InputNumber
          mode="spinner"
          value={maxValue ?? null}
          onChange={handleMaxChange}
          onBlur={onBlur}
          placeholder={maxPlaceholder || intl.formatMessage({ id: 'formFields.to' })}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          status={status}
          controls={false}
          style={{ width: 90, ...style }}
        />
      </div>
    );
  }

  // Single mode
  const handleChange = (val: number | null) => {
    onChange?.(val ?? undefined);
  };

  return (
    <InputNumber
      id={id}
      mode="spinner"
      value={value ?? null}
      onChange={handleChange}
      onBlur={onBlur}
      placeholder={placeholder}
      disabled={disabled}
      min={min}
      max={max}
      step={step}
      status={status}
      controls={controls ?? true}
      className={className}
      style={style}
    />
  );
}
