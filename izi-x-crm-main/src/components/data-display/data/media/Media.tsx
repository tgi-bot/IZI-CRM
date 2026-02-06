import React from 'react';
import { cn } from '@/src/components';
import { normalizeMediaUrl } from './utils/normalizeMediaUrl';

export interface MediaProps {
  src?: string | null;
  alt?: string;
  className?: string;
  /** Rendered when src is missing or fails to load */
  fallback?: React.ReactNode;
}

export function Media({ src, alt = '', className, fallback }: MediaProps): React.JSX.Element {
  const normalizedSrc = normalizeMediaUrl(src);

  if (!normalizedSrc) {
    return <>{fallback ?? null}</>;
  }

  // NOTE: We don't attach onError handling here yet (would need state).
  // For now, we keep it as a lightweight normalized <img>.
  return <img src={normalizedSrc} alt={alt} className={cn(className)} />;
}
