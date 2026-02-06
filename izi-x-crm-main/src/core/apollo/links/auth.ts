import { SetContextLink } from '@apollo/client/link/context';

export function createAuthLink(token: string | null): SetContextLink {
  return new SetContextLink((_prevContext, _operation) => {
    const headers: Record<string, string> = {
      ...(_prevContext.headers as Record<string, string>),
    };

    if (token) {
      headers.authorization = `Bearer ${token}`;
    }

    return { headers };
  });
}
