import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import {
  StartSessionDocument,
  EndSessionDocument,
  type StartSessionMutation,
  type StartSessionMutationVariables,
  type EndSessionMutation,
  type EndSessionMutationVariables,
} from '@graphql/generated/graphql';

type ActionType = 'start' | 'end';

const MUTATION_DOCUMENTS = {
  start: StartSessionDocument,
  end: EndSessionDocument,
} as const;

const ACTION_KEYS = {
  start: {
    success: 'sessions.entity.actions.start.success',
    error: 'sessions.entity.actions.start.error',
  },
  end: {
    success: 'sessions.entity.actions.end.success',
    error: 'sessions.entity.actions.end.error',
  },
} as const;

export function useSessionAction(type: ActionType) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const [error, setError] = useState<Error | null>(null);

  const [mutate, state] = useMutation<
    StartSessionMutation | EndSessionMutation,
    StartSessionMutationVariables | EndSessionMutationVariables
  >(MUTATION_DOCUMENTS[type]);

  const execute = async (sessionId: string) => {
    setError(null);
    try {
      const result = await mutate({
        variables: {
          input: { sessionId },
        } as StartSessionMutationVariables | EndSessionMutationVariables,
      });

      snackbar.success(t(ACTION_KEYS[type].success));
      if (type === 'start') {
        return (result.data as StartSessionMutation)?.startSession?.session ?? null;
      } else {
        return (result.data as EndSessionMutation)?.endSession?.session ?? null;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t(ACTION_KEYS[type].error);
      const e = new Error(msg);

      setError(e);
      throw e;
    }
  };

  if (type === 'start') {
    return {
      start: execute,
      loading: state.loading,
      error,
    };
  } else {
    return {
      end: execute,
      loading: state.loading,
      error,
    };
  }
}
