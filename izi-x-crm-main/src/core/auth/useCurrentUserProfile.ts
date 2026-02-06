import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import {
  GetCurrentUserProfileDocument,
  type GetCurrentUserProfileQuery,
} from '@graphql/generated/graphql';
import { useAuth } from './useAuth';

export function useCurrentUserProfile(): NonNullable<GetCurrentUserProfileQuery['userProfile']> {
  const auth = useAuth();

  const { data } = useSuspenseQuery<GetCurrentUserProfileQuery>(
    GetCurrentUserProfileDocument,
    auth.authenticated
      ? {
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );

  const user = data?.userProfile ?? null;

  if (!user) {
    // WHY: in CRM flows user profile is required; unauthenticated/unauthorized cases are handled by routing.
    throw new Error('useCurrentUserProfile: userProfile is null');
  }

  return user;
}
