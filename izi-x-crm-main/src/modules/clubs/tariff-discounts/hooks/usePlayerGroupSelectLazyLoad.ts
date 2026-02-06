import { usePlayerGroupSelectLazyLoad as useSharedPlayerGroupSelectLazyLoad } from '@/src/components';

export interface UsePlayerGroupSelectLazyLoadParams {
  clubId: string;
}
export function usePlayerGroupSelectLazyLoad({ clubId }: UsePlayerGroupSelectLazyLoadParams) {
  return useSharedPlayerGroupSelectLazyLoad({ clubId });
}
