import { NavigationEntryUnion } from './types';
import { entityRegistry } from '@/src/entities/registry';

export function decodeIdFromUrl(encoded: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(atob(encoded)));

    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function buildUrlWithEntity(
  pathname: string,
  rootEntity: NavigationEntryUnion | null
): string {
  const url = new URL(window.location.origin + pathname);

  if (rootEntity) {
    // Serialize JSON object ID to encoded string for URL
    url.searchParams.set(
      entityRegistry[rootEntity.type].paramName,
      btoa(encodeURIComponent(JSON.stringify(rootEntity.id)))
    );
  }

  return url.toString();
}
