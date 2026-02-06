import { useCallback, useEffect, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  GenerateDevicePairingCodeDocument,
  type GenerateDevicePairingCodeMutation,
  type GenerateDevicePairingCodeMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';

export function useDevicePairingCode() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [generateMutation, { loading }] = useMutation<
    GenerateDevicePairingCodeMutation,
    GenerateDevicePairingCodeMutationVariables
  >(GenerateDevicePairingCodeDocument);

  useEffect(() => {
    if (!code || !expiresAt) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(interval);
  }, [code, expiresAt]);
  useEffect(() => {
    if (code && expiresAt && expiresAt <= now) {
      setCode(null);
      setExpiresAt(null);
    }
  }, [expiresAt, now, code]);
  const generate = useCallback(async () => {
    if (!clubId) return;
    try {
      const { data } = await generateMutation({
        variables: {
          input: {
            clubId,
          },
        },
      });

      if (data?.generateDevicePairingCode) {
        const pairingCode = data.generateDevicePairingCode;

        setCode(pairingCode.code);
        setExpiresAt(new Date(pairingCode.expiresAt).getTime());
      }
    } catch {
      snackbar.error(intl.formatMessage({ id: 'errors.server.detailGeneric' }));
    }
  }, [clubId, generateMutation, intl]);
  const regenerate = generate;
  const expiresInMs = expiresAt ? Math.max(0, expiresAt - now) : null;

  return {
    values: { token: code, expiresAt, expiresInMs },
    meta: { loading },
    handlers: {
      generate,
      regenerate,
    },
  };
}
