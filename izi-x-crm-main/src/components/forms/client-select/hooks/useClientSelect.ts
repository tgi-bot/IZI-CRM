import * as React from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  ClubPlayerFieldsForFilterFragmentDoc,
  ClubPlayerListFieldsFragmentDoc,
  GetClubPlayerMinimalDocument,
  GetClubPlayersForFilterDocument,
  PlayerFieldsFragmentDoc,
  TransactionPlayerFieldsFragmentDoc,
  type ClubPlayerListFieldsFragment,
} from '@graphql/generated/graphql';
import { useCurrentClubSafe } from '@/src/pages/crm/hooks';
import { formatPhoneText, formatPlayerNameText } from '@/src/components';
import { CREATE_CLIENT_VALUE, UNKNOWN_GUEST_VALUE, type ClientSelectOption } from '../types';
import type { CreateClientFormState } from '../../client-register';

type ClientSelectLoadPageArgs = { offset: number; search?: string };
type ClientSelectLoadPageResult = { items: ClientSelectOption[]; hasMore: boolean };

export interface UseClientSelectParams {
  value: unknown;
  mode?: 'multiple' | 'tags';
  hideCreateClient?: boolean;
  hideUnknownGuest?: boolean;
  additionalOptions?: ClientSelectOption[];
  onCreateClient?: (data: CreateClientFormState) => Promise<string | void>;
  onChange?: (value: string | string[] | null) => void;
  onFreshClientData?: (data: {
    playerId: string;
    gamingBalanceMinor: number;
    bonusBalanceMinor: number;
  }) => void;
  onOpenChange?: (open: boolean) => void;
  customLabelRender?: boolean;
}

export interface UseClientSelectResult {
  clubId: string;
  currencyMultiplier: number | null;
  currency: string | null;
  additionalOptions: ClientSelectOption[];
  lazy: {
    loadPage: (args: ClientSelectLoadPageArgs) => Promise<ClientSelectLoadPageResult>;
    loadOne: (value: string) => Promise<ClientSelectOption | null>;
  };
  selectedOption: ClientSelectOption | null;
  createClientModal: {
    canShow: boolean;
    isOpen: boolean;
    open: () => void;
    close: () => void;
    onSuccess: (playerId: string) => void;
  };
  handlers: {
    onOpenChange: (open: boolean) => void;
    onSelect: (selectedValue: string) => void;
    onChange: (val: string | string[] | undefined) => void;
  };
}

export function useClientSelect(params: UseClientSelectParams): UseClientSelectResult {
  const {
    value,
    mode,
    hideCreateClient,
    hideUnknownGuest,
    additionalOptions: additionalOptionsProp,
    onCreateClient,
    onChange: onChangeProp,
    onFreshClientData,
    onOpenChange: onOpenChangeProp,
    customLabelRender,
  } = params;

  const apolloClient = useApolloClient();
  const clubCtx = useCurrentClubSafe();
  const clubId = clubCtx?.clubId ?? '';
  const club = clubCtx?.club ?? null;
  const currencyMultiplier = club?.currencyMultiplier ?? null;
  const currency = club?.currency ?? null;

  const LIMIT = 100;
  const loadPage = React.useCallback(
    async ({ offset, search }: ClientSelectLoadPageArgs): Promise<ClientSelectLoadPageResult> => {
      if (!clubId) return { items: [], hasMore: false };

      const { data } = await apolloClient.query({
        query: GetClubPlayersForFilterDocument,
        variables: {
          filters: {
            clubId,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.clubPlayers?.items ?? [];
      const totalCount = data?.clubPlayers?.totalCount ?? 0;

      const mapped: ClientSelectOption[] = items.map((p) => {
        const fragment = getFragmentData(ClubPlayerFieldsForFilterFragmentDoc, p);
        const playerData = getFragmentData(TransactionPlayerFieldsFragmentDoc, fragment.player);

        const fullName = formatPlayerNameText(playerData.name, playerData.surname);
        const formattedPhone = playerData.phone ? formatPhoneText(playerData.phone) : null;
        const label = fullName || formattedPhone || playerData.email || playerData.id;

        return {
          label,
          value: playerData.id,
          firstName: playerData.name,
          lastName: playerData.surname,
          phone: playerData.phone,
          email: playerData.email,
          gamingBalanceMinor: Number(fragment.gamingBalance?.minor ?? 0),
          bonusBalanceMinor: Number(fragment.bonusBalance?.minor ?? 0),
        };
      });

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadOne = React.useCallback(
    async (playerId: string): Promise<ClientSelectOption | null> => {
      if (!clubId) return { value: playerId, label: playerId };

      const { data } = await apolloClient.query({
        query: GetClubPlayerMinimalDocument,
        variables: { clubId, playerId },
        fetchPolicy: 'cache-first',
      });

      const clubPlayer: ClubPlayerListFieldsFragment | null = data?.clubPlayer
        ? getFragmentData(ClubPlayerListFieldsFragmentDoc, data.clubPlayer)
        : null;

      const player = clubPlayer?.player
        ? getFragmentData(PlayerFieldsFragmentDoc, clubPlayer.player)
        : null;

      const fullName = formatPlayerNameText(player?.name, player?.surname);
      const formattedPhone = player?.phone ? formatPhoneText(player.phone) : null;
      const label = fullName || formattedPhone || player?.email || playerId;

      return {
        value: playerId,
        label,
        firstName: player?.name ?? null,
        lastName: player?.surname ?? null,
        phone: player?.phone ?? null,
        email: player?.email ?? null,
        gamingBalanceMinor: Number(clubPlayer?.gamingBalance?.minor ?? 0),
        bonusBalanceMinor: Number(clubPlayer?.bonusBalance?.minor ?? 0),
      };
    },
    [apolloClient, clubId]
  );

  const additionalOptions = additionalOptionsProp ?? [];

  const latestFreshRequestRef = React.useRef(0);
  const [isCreateClientModalOpen, setIsCreateClientModalOpen] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState<ClientSelectOption | null>(null);

  const openCreateClientModal = React.useCallback(() => {
    setIsCreateClientModalOpen(true);
  }, []);

  const closeCreateClientModal = React.useCallback(() => {
    setIsCreateClientModalOpen(false);
  }, []);

  const onCreateClientSuccess = React.useCallback(
    (playerId: string) => {
      onChangeProp?.(playerId);
      setIsCreateClientModalOpen(false);
    },
    [onChangeProp]
  );

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      onOpenChangeProp?.(open);
    },
    [onOpenChangeProp]
  );

  const onSelect = React.useCallback(
    (selectedValue: string) => {
      if (selectedValue === CREATE_CLIENT_VALUE) {
        openCreateClientModal();

        return;
      }

      if (mode !== 'multiple' && selectedValue === UNKNOWN_GUEST_VALUE) {
        if (hideUnknownGuest) return;
        // Guest player will be registered when order is submitted.
        onChangeProp?.(UNKNOWN_GUEST_VALUE);

        return;
      }
    },
    [hideUnknownGuest, mode, onChangeProp, openCreateClientModal]
  );

  const onChange = React.useCallback(
    (val: string | string[] | undefined) => {
      if (mode === 'multiple') {
        if (Array.isArray(val)) {
          onChangeProp?.(val);
        } else {
          onChangeProp?.(val ? [val] : []);
        }

        return;
      }

      if (val === CREATE_CLIENT_VALUE) return;
      if (val === UNKNOWN_GUEST_VALUE) return;
      if (Array.isArray(val)) return;

      const playerId = typeof val === 'string' ? val : null;

      onChangeProp?.(playerId);

      if (!clubId || !playerId) return;

      const requestId = ++latestFreshRequestRef.current;

      void apolloClient
        .query({
          query: GetClubPlayerMinimalDocument,
          variables: {
            clubId,
            playerId,
          },
          fetchPolicy: 'network-only',
        })
        .then(({ data }) => {
          if (latestFreshRequestRef.current !== requestId) return;

          const clubPlayer = data?.clubPlayer
            ? getFragmentData(ClubPlayerListFieldsFragmentDoc, data.clubPlayer)
            : null;

          if (!clubPlayer) return;

          onFreshClientData?.({
            playerId,
            gamingBalanceMinor: Number(clubPlayer.gamingBalance?.minor ?? 0),
            bonusBalanceMinor: Number(clubPlayer.bonusBalance?.minor ?? 0),
          });
        })
        .catch(() => {
          // Silent: keep selection responsive
        });
    },
    [apolloClient, clubId, mode, onChangeProp, onFreshClientData]
  );

  React.useEffect(() => {
    if (!customLabelRender || mode === 'multiple') {
      setSelectedOption(null);

      return;
    }

    const v = value;

    if (!clubId || !v || Array.isArray(v)) {
      setSelectedOption(null);

      return;
    }

    const playerId = String(v);

    if (playerId === CREATE_CLIENT_VALUE || playerId === UNKNOWN_GUEST_VALUE) {
      setSelectedOption(null);

      return;
    }

    let cancelled = false;

    void loadOne(playerId).then((opt) => {
      if (cancelled) return;
      setSelectedOption(opt);
    });

    return () => {
      cancelled = true;
    };
  }, [clubId, customLabelRender, loadOne, mode, value]);

  return {
    clubId,
    currencyMultiplier,
    currency,
    additionalOptions,
    lazy: {
      loadPage,
      loadOne,
    },
    selectedOption,
    createClientModal: {
      canShow: !hideCreateClient && Boolean(onCreateClient || clubId),
      isOpen: isCreateClientModalOpen,
      open: openCreateClientModal,
      close: closeCreateClientModal,
      onSuccess: onCreateClientSuccess,
    },
    handlers: {
      onOpenChange,
      onSelect,
      onChange,
    },
  };
}
