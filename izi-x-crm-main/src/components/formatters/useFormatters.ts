import * as React from 'react';
import { useIntl } from 'react-intl';
import { createFormatters } from './createFormatters';
import type { Formatters } from './types';

export function useFormatters(): Formatters {
  const intl = useIntl();

  return React.useMemo(() => createFormatters(intl), [intl]);
}
