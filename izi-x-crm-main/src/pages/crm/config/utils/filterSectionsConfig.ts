import type { PageConfig, SectionConfig, SectionItemConfig } from '../types';

export function filterSectionsConfig(
  sectionsConfig: SectionConfig[],
  params: {
    keepItem?: (item: SectionItemConfig) => boolean;
    keepPage?: (page: PageConfig) => boolean;
  }
): SectionConfig[] {
  return sectionsConfig
    .map((section) => {
      const items = section.items
        .filter((item) => (params.keepItem ? params.keepItem(item) : true))
        .map((item) => ({
          ...item,
          pages: params.keepPage ? item.pages.filter(params.keepPage) : item.pages,
        }))
        .filter((item) => item.pages.length > 0);

      return { ...section, items };
    })
    .filter((section) => section.items.length > 0);
}
