import type { AccessKey } from '@/src/core';
import type { SectionConfig } from '../types';
import { filterSectionsConfig } from './filterSectionsConfig';

export function filterAccessSectionsConfig(
  sectionsConfig: SectionConfig[],
  hasAll: (access: AccessKey | AccessKey[]) => boolean
): SectionConfig[] {
  return filterSectionsConfig(sectionsConfig, {
    keepPage: (page) => !page.access || hasAll(page.access),
  });
}
