import { useState } from 'react';
import type { MediaValue } from '@/src/components';
import { ClubMediaFieldsFragment } from '@/src/generated/graphql';

export function useMediaFieldsForm(params: { clubMedia?: ClubMediaFieldsFragment }) {
  const [logo, setLogo] = useState<MediaValue>(() => ({
    mediaId: params.clubMedia?.logoMedia?.id,
    url: params.clubMedia?.logoMedia?.url,
  }));

  const [cover, setCover] = useState<MediaValue>(() => ({
    mediaId: params.clubMedia?.coverMedia?.id,
    url: params.clubMedia?.coverMedia?.url,
  }));

  const [interior, setInterior] = useState<MediaValue[]>(() => {
    const mediaIds = params.clubMedia?.media?.map((m) => m.id) ?? [];
    const urls = params.clubMedia?.media?.map((m) => m.url) ?? [];

    return Array.from({ length: 5 }, (_, index) => ({
      mediaId: mediaIds[index],
      url: urls[index],
    }));
  });

  const setInteriorAt = (index: number, next: MediaValue) => {
    setInterior((prev) => {
      const copy = [...prev];

      copy[index] = next;

      return copy;
    });
  };

  return {
    values: { logo, cover, interior },
    setLogo,
    setCover,
    setInteriorAt,
  };
}
