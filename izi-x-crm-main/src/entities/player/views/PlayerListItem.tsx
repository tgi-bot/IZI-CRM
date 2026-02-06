import React from 'react';
import type { FC } from 'react';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { User, Coins, Gift } from 'lucide-react';
import { useUrlEntity } from '@/src/core';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import type { ClubPlayerListFieldsFragment } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { PlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { FormattedPhone, FormattedPlayerName } from '@/src/components';

interface PlayerListItemProps {
  player: ClubPlayerListFieldsFragment;
  title?: string;
  onClick?: () => void;
}

export const PlayerListItem: FC<PlayerListItemProps> = ({
  player,
  title,
  onClick: externalOnClick,
}) => {
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const urlEntityHook = useUrlEntity({
    entityType: EntityType.PLAYER,
  });

  const handleClick =
    externalOnClick ||
    (() => {
      urlEntityHook.openEntity({ playerId: player.playerId, clubId: player.clubId });
    });

  const playerData = player.player
    ? getFragmentData(PlayerFieldsFragmentDoc, player.player)
    : undefined;

  const rightContent = (
    <div className="flex flex-col items-end gap-1 text-xs">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Coins size={12} className="text-muted-foreground" />
        <span className="font-medium">{formatAmount(player.gamingBalance)}</span>
      </div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Gift size={12} className="text-muted-foreground" />
        <span className="font-medium">{formatAmount(player.bonusBalance)}</span>
      </div>
    </div>
  );

  return (
    <EntityListItem
      title={title}
      icon={User}
      primaryText={
        playerData ? (
          <FormattedPlayerName
            name={playerData.name}
            surname={playerData.surname}
            fallback={player.playerId}
          />
        ) : (
          player.playerId
        )
      }
      secondaryText={
        playerData ? (
          <FormattedPhone value={playerData.phone} fallback={playerData.email || undefined} />
        ) : undefined
      }
      rightContent={rightContent}
      onClick={handleClick}
    />
  );
};
