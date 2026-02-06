import type { SectionConfig } from '../types';
import { filterSectionsConfig } from './filterSectionsConfig';

export function filterPrototypesSectionsConfig(
  sectionsConfig: SectionConfig[],
  showPrototypes: boolean
): SectionConfig[] {
  if (showPrototypes) return sectionsConfig;

  return filterSectionsConfig(sectionsConfig, {
    keepItem: (item) => item.isPrototype !== true,
    keepPage: (page) => page.isPrototype !== true,
  });
}
