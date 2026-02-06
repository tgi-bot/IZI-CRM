import { formatPlayerName as formatPlayerNameInternal } from '../internal/baseFormat';

export function formatPlayerNameText(
  name?: string | null,
  surname?: string | null,
  fallback: string = ''
): string {
  return formatPlayerNameInternal(name, surname, fallback);
}
