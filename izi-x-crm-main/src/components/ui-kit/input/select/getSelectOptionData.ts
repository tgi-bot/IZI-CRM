export function getSelectOptionData<T extends { value?: unknown }>(opt: unknown): T | null {
  if (!opt || typeof opt !== 'object') return null;

  // AntD `Select` optionRender receives an internal object:
  // - usually `{ data: option }`
  // - sometimes the option itself
  // - group nodes won't have `value`
  const raw = 'data' in opt ? ((opt as { data?: unknown }).data ?? opt) : opt;

  if (!raw || typeof raw !== 'object') return null;
  if (!('value' in raw)) return null;

  return raw as T;
}
