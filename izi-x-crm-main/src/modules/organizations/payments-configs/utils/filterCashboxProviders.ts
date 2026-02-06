import type { OrganizationCashboxProviderFieldsFragment } from '@graphql/generated/graphql';
import type { Provider } from '@/src/modules/organizations/providers/types';

export function filterCashboxProviders(
  providers: Provider[],
  countryCode?: string
): Array<{ id: string; name: string }> {
  return providers
    .filter(
      (
        p
      ): p is {
        type: 'cashbox';
        data: OrganizationCashboxProviderFieldsFragment;
      } => p.type === 'cashbox'
    )
    .filter((p) => !countryCode || p.data.countryCode === countryCode)
    .map((p) => ({
      id: p.data.id,
      name: `${p.data.adapter} - ${p.data.countryCode}`,
    }));
}
