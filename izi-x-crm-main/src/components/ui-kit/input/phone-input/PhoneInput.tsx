import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, KeyboardEvent } from 'react';
import * as React from 'react';
import { Input, type InputRef } from 'antd';
import { cn } from '@/src/components';
import { PHONE_NUMBER_PATTERNS } from './phone-patterns.constants';
import { useIntl } from 'react-intl';

export interface PhoneInputProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'onChange' | 'value'
> {
  isInvalid?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  patterns?: readonly string[];
  inline?: boolean;
  displayClassName?: string;
}

const createPatternCache = (patterns: readonly string[]) => {
  return patterns
    .map((pattern) => {
      const digits = pattern.replace(/\D/g, '');

      return {
        digits,
        digitLength: digits.length,
        mask: pattern.replace(/\d/g, '#'),
      };
    })
    .sort((a, b) => b.digitLength - a.digitLength);
};

const extractDigits = (str: string, startIndex = 0): string => {
  let result = '';

  for (let i = startIndex; i < str.length; i++) {
    const char = str[i];

    if (char >= '0' && char <= '9') {
      result += char;
    }
  }

  return result;
};

const formatNumberWithMask = (phone: string, mask: string): string => {
  let formattedNumber = '';
  let phoneIndex = 0;
  const maskLen = mask.length;
  const phoneLen = phone.length;

  for (let i = 0; i < maskLen && phoneIndex < phoneLen; i++) {
    if (mask[i] === '#') {
      formattedNumber += phone[phoneIndex++];
    } else {
      formattedNumber += mask[i];
    }
  }

  return formattedNumber;
};

const getMaskDigitCount = (mask: string): number => {
  let count = 0;

  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === '#') count++;
  }

  return count;
};

const patternCache = createPatternCache(PHONE_NUMBER_PATTERNS);
const defaultMask = '+# (###) ###-##-##';
const maskCache = new Map<string, string>();

const getMask = (phone: string): string => {
  if (phone.length === 0) {
    return defaultMask;
  }

  const cached = maskCache.get(phone);

  if (cached) {
    return cached;
  }

  for (let i = 0; i < patternCache.length; i++) {
    const cached = patternCache[i];

    if (phone.startsWith(cached.digits)) {
      maskCache.set(phone, cached.mask);
      if (maskCache.size > 200) {
        const firstKey = maskCache.keys().next().value;

        maskCache.delete(firstKey);
      }

      return cached.mask;
    }
  }

  maskCache.set(phone, defaultMask);

  return defaultMask;
};

const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      className,
      isInvalid,
      value,
      onChange,
      patterns: _patterns = PHONE_NUMBER_PATTERNS,
      inline,
      displayClassName,
      ...props
    },
    ref
  ) => {
    const intl = useIntl();
    const [displayValue, setDisplayValue] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState('');
    const inputRef = useRef<InputRef>(null);
    const displayRef = useRef<HTMLDivElement>(null);
    const isControlled = value !== undefined;
    const lastValueRef = useRef('');
    const [minWidth, setMinWidth] = useState<number | undefined>(undefined);

    useImperativeHandle(ref, () => inputRef.current?.input as HTMLInputElement);

    const formatPhone = useCallback((inputValue: string): { formatted: string; digits: string } => {
      const digitsOnly = extractDigits(inputValue);

      if (!digitsOnly) {
        return { formatted: '', digits: '' };
      }

      const mask = getMask(digitsOnly);
      const maxDigits = getMaskDigitCount(mask);
      const limitedDigits = digitsOnly.slice(0, maxDigits);
      const formatted = formatNumberWithMask(limitedDigits, mask);

      return { formatted, digits: limitedDigits };
    }, []);

    useEffect(() => {
      if (inline && displayRef.current && !isEditing) {
        const width = displayRef.current.offsetWidth;

        if (width > 0) {
          setMinWidth(width);
        }
      }
    }, [inline, isEditing, displayValue]);

    useEffect(() => {
      if (isEditing && inputRef.current?.input) {
        inputRef.current.input.focus();
        inputRef.current.input.select();
      }
    }, [isEditing]);

    useEffect(() => {
      if (inline && !isEditing) {
        setEditValue(displayValue);
      }
    }, [inline, isEditing, displayValue]);

    const handleClick = () => {
      if (inline && !props.disabled) {
        setIsEditing(true);
        setEditValue(displayValue);
      }
    };

    const handleSave = () => {
      if (editValue !== displayValue) {
        const { digits } = formatPhone(editValue);
        const valueToEmit = digits ? `+${digits}` : '';

        if (onChange) {
          onChange(valueToEmit);
        }
      }

      setIsEditing(false);
    };

    const handleCancel = () => {
      setEditValue(displayValue);
      setIsEditing(false);
    };

    const handleInput = useCallback(
      (e: ChangeEvent<HTMLInputElement>): void => {
        const inputValue = e.target.value;
        const { formatted, digits } = formatPhone(inputValue);

        if (inline) {
          setEditValue(formatted);
        } else {
          setDisplayValue(formatted);
        }

        if (onChange) {
          const valueToEmit = digits ? `+${digits}` : '';

          if (valueToEmit !== lastValueRef.current) {
            lastValueRef.current = valueToEmit;
            onChange(valueToEmit);
          }
        }
      },
      [formatPhone, onChange, inline]
    );

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (inline) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSave();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          handleCancel();
        }
      }
    };

    const handleBlur = () => {
      if (inline) {
        handleSave();
      }
    };

    useEffect(() => {
      if (isControlled && value !== undefined) {
        const digitsOnly = value.startsWith('+') ? extractDigits(value, 1) : extractDigits(value);

        if (digitsOnly !== lastValueRef.current.replace(/^\+/, '')) {
          const { formatted } = formatPhone(digitsOnly);

          setDisplayValue(formatted);
          lastValueRef.current = digitsOnly ? `+${digitsOnly}` : '';
        }
      } else if (!isControlled && displayValue === '' && props.defaultValue) {
        const defaultValue = String(props.defaultValue);
        const digitsOnly = extractDigits(defaultValue);

        if (digitsOnly) {
          const { formatted } = formatPhone(digitsOnly);

          setDisplayValue(formatted);
        }
      }
    }, [value, isControlled, formatPhone, displayValue, props.defaultValue]);

    if (inline && !isEditing) {
      const isEmpty = !displayValue;

      return (
        <div
          ref={displayRef}
          onClick={handleClick}
          className={cn(
            'flex h-10 w-full items-center cursor-text transition-colors overflow-hidden py-2',
            !props.disabled && 'hover:bg-muted/50 rounded',
            isEmpty && 'text-muted-foreground',
            props.disabled && 'cursor-not-allowed opacity-50',
            displayClassName
          )}
          title={
            props.disabled
              ? undefined
              : displayValue || intl.formatMessage({ id: 'common.clickToEdit' })
          }
          style={{
            minWidth: minWidth ? `${minWidth}px` : undefined,
          }}
        >
          <span className="whitespace-nowrap overflow-hidden text-ellipsis">
            {displayValue || props.placeholder}
          </span>
        </div>
      );
    }

    const { size: _size, ...inputProps } = props;

    return (
      <Input
        ref={inputRef}
        type="tel"
        value={inline ? editValue : displayValue}
        onChange={handleInput}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        status={isInvalid ? 'error' : undefined}
        className={cn(className)}
        style={inline && minWidth ? { minWidth: `${minWidth}px` } : undefined}
        disabled={inputProps.disabled}
        placeholder={inputProps.placeholder}
        id={inputProps.id}
        name={inputProps.name}
        autoComplete={inputProps.autoComplete}
        required={inputProps.required}
        readOnly={inputProps.readOnly}
        tabIndex={inputProps.tabIndex}
        aria-label={inputProps['aria-label']}
        aria-labelledby={inputProps['aria-labelledby']}
        aria-describedby={inputProps['aria-describedby']}
        aria-invalid={inputProps['aria-invalid']}
      />
    );
  }
);

PhoneInput.displayName = 'PhoneInput';

export { PhoneInput };
