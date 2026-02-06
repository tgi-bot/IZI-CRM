function encodeSegment(value: string): string {
  return encodeURIComponent(value);
}

function joinAbsolutePath(...segments: Array<string | undefined | null>): string {
  const cleaned = segments
    .filter((s): s is string => Boolean(s && s.length > 0))
    .map((s) => s.replace(/^\/+|\/+$/g, ''));

  return `/${cleaned.join('/')}`;
}

export const routeBuild = {
  crm: {
    org: (organizationId: string, pageId?: string): string =>
      joinAbsolutePath(
        'orgs',
        encodeSegment(organizationId),
        pageId ? encodeSegment(pageId) : undefined
      ),
    club: (clubId: string, pageId?: string): string =>
      joinAbsolutePath('clubs', encodeSegment(clubId), pageId ? encodeSegment(pageId) : undefined),
  },
} as const;
