import { PHONE_NUMBER_PATTERNS } from '@/src/components';

export type DateFormat = 'short' | 'long' | 'datetime';

export function formatDate(
  timestamp: number | string,
  format: DateFormat = 'short',
  locale: string = 'ru-RU'
): string {
  try {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp);

    if (isNaN(date.getTime())) {
      return String(timestamp);
    }

    if (format === 'datetime') {
      return date.toLocaleString(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    if (format === 'short') {
      return date.toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    }

    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return String(timestamp);
  }
}

export function formatTime(timestamp: number | string, locale: string = 'ru-RU'): string {
  try {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp);

    if (isNaN(date.getTime())) {
      return String(timestamp);
    }

    return date.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(timestamp);
  }
}

export function formatNumber(value: unknown, locale: string = 'ru-RU'): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return value.toLocaleString(locale);
  }

  if (typeof value === 'string') {
    const num = Number(value);

    return isNaN(num) ? value : num.toLocaleString(locale);
  }

  return String(value);
}

export function formatPlayerName(
  name?: string | null,
  surname?: string | null,
  fallback: string = ''
): string {
  const nameTrimmed = name?.trim();
  const surnameTrimmed = surname?.trim();

  if (nameTrimmed && surnameTrimmed) {
    return `${nameTrimmed} ${surnameTrimmed}`;
  }

  if (nameTrimmed) {
    return nameTrimmed;
  }

  if (surnameTrimmed) {
    return surnameTrimmed;
  }

  return fallback;
}

interface PatternCacheEntry {
  digits: string;
  digitLength: number;
  mask: string;
}

const createPatternCache = (patterns: readonly string[]): PatternCacheEntry[] => {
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
const MAX_CACHE_SIZE = 200;

const getMask = (phone: string): string => {
  if (phone.length === 0) {
    return defaultMask;
  }

  const cached = maskCache.get(phone);

  if (cached) {
    return cached;
  }

  for (let i = 0; i < patternCache.length; i++) {
    const cachedPattern = patternCache[i];

    if (phone.startsWith(cachedPattern.digits)) {
      maskCache.set(phone, cachedPattern.mask);
      if (maskCache.size > MAX_CACHE_SIZE) {
        const firstKey = maskCache.keys().next().value as string | undefined;

        if (firstKey) maskCache.delete(firstKey);
      }

      return cachedPattern.mask;
    }
  }

  maskCache.set(phone, defaultMask);

  return defaultMask;
};

export function formatPhone(
  value: string | number | null | undefined,
  patterns?: readonly string[]
): string {
  if (value === null || value === undefined) {
    return '';
  }

  try {
    const valueStr = String(value);
    const digitsOnly = extractDigits(valueStr);

    if (!digitsOnly) {
      return '';
    }

    const cache = patterns ? createPatternCache(patterns) : patternCache;
    const mask = patterns
      ? (() => {
          for (let i = 0; i < cache.length; i++) {
            const entry = cache[i];

            if (digitsOnly.startsWith(entry.digits)) {
              return entry.mask;
            }
          }

          return defaultMask;
        })()
      : getMask(digitsOnly);

    const maxDigits = getMaskDigitCount(mask);
    const limitedDigits = digitsOnly.slice(0, maxDigits);
    const formatted = formatNumberWithMask(limitedDigits, mask);

    return formatted;
  } catch {
    return value != null ? String(value) : '';
  }
}

export function formatDurationWithSeconds(seconds: number): string {
  if (typeof seconds !== 'number' || !isFinite(seconds) || seconds < 0) {
    return String(seconds);
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  return `${minutes}:${String(secs).padStart(2, '0')}`;
}
