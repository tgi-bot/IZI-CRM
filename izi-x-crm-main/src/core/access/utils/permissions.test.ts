import { describe, expect, it, vi } from 'vitest';
import { ClubPermissions, OrgPermissions } from '@graphql/generated/graphql';
import type { UserPermissionsPayload } from '@graphql/generated/graphql';

// ---- Fixtures (to avoid tests breaking when app config changes) ----
// IMPORTANT: keep keys aligned with real AccessKey strings (so types stay compatible),
// but keep the graph small and explicit for deterministic tests.
vi.mock('../configs/config', () => ({
  ACCESS_CONFIG: {
    'org.base': {},
    'org.settings': { dependsOn: ['org.base'], ownerOnly: true },
    'org.users': { dependsOn: ['org.base'], requireFullAccess: true },
    'club.base': { dependsOn: ['org.base'] },
    'club.catalog': { dependsOn: ['club.base'] },
  } as const,
}));

vi.mock('../configs/permissionOwner', () => ({
  CLUB_PERMISSION_OWNER: {
    // NOTE: we use string enum values directly to avoid depending on import initialization order.
    DEVICE_READ: 'club.base',
    PRODUCT_CREATE: 'club.catalog',
  },
  ORG_PERMISSION_OWNER: {
    PLAYER_GROUP_READ: 'org.base',
  },
}));

// ---- Imports under test (must come after mocks) ----
import {
  expandAccessKeys,
  getReverseDependencies,
  hasAccess,
  hasAllPermissions,
  inferAccessKeysFromPermissions,
  resolveRequiredPermissions,
  selectAccessKey,
  unselectAccessKey,
} from './permissions';

function makePermissionsPayload(input: {
  fullAccess?: boolean;
  club?: ClubPermissions[];
  org?: OrgPermissions[];
}): UserPermissionsPayload {
  return {
    __typename: 'UserPermissionsPayload',
    fullAccess: input.fullAccess ?? false,
    clubPermissions: input.club ?? [],
    orgPermissions: input.org ?? [],
  };
}

describe('core/access/utils', () => {
  const KEY_ORG_BASE = 'org.base' as const;
  const KEY_ORG_SETTINGS = 'org.settings' as const;
  const KEY_ORG_USERS = 'org.users' as const;
  const KEY_CLUB_BASE = 'club.base' as const;
  const KEY_CLUB_CATALOG = 'club.catalog' as const;

  describe('keys', () => {
    it('expandAccessKeys: includes dependency chain', () => {
      const closure = expandAccessKeys([KEY_CLUB_CATALOG]);

      expect(closure).toEqual([KEY_ORG_BASE, KEY_CLUB_BASE, KEY_CLUB_CATALOG]);
    });
  });

  describe('permissions', () => {
    it('resolveRequiredPermissions: includes permissions from the key and its deps', () => {
      const required = resolveRequiredPermissions([KEY_CLUB_CATALOG]);

      // direct perms from both catalog and base must be included
      expect(required.club).toContain(ClubPermissions.ProductCreate);
      expect(required.club).toContain(ClubPermissions.DeviceRead);
    });

    it('hasAllPermissions: fullAccess=true short-circuits to true', () => {
      const permissions = makePermissionsPayload({ fullAccess: true });

      expect(
        hasAllPermissions(permissions, {
          club: [ClubPermissions.DeviceRead],
        })
      ).toBe(true);
    });
  });

  describe('checks (hasAccess)', () => {
    it('hasAccess: AND semantics (default) require full closure grants', () => {
      const required = resolveRequiredPermissions([KEY_CLUB_CATALOG]);

      // Missing many required perms => no access.
      const permissions = makePermissionsPayload({ club: [], org: [] });

      expect(hasAllPermissions(permissions, required)).toBe(false);

      // If we actually have all required perms, access is true.
      const permissionsAll = makePermissionsPayload({
        club: required.club,
        org: required.org,
      });

      expect(hasAllPermissions(permissionsAll, required)).toBe(true);
    });

    it('hasAccess: OR semantics (mode=any) passes if any key is satisfied', () => {
      const required = resolveRequiredPermissions([KEY_CLUB_CATALOG]);
      const permissions = makePermissionsPayload({ club: required.club, org: required.org });

      // user satisfies club.catalog but not org.users => should still pass in OR mode

      expect(hasAccess(permissions, [KEY_ORG_USERS, KEY_CLUB_CATALOG], { mode: 'any' })).toBe(true);
    });

    it('hasAccess: ownerOnly keys require isOrgOwner (even with fullAccess)', () => {
      const permissions = makePermissionsPayload({ fullAccess: true });

      expect(hasAccess(permissions, KEY_ORG_SETTINGS, { isOrgOwner: false })).toBe(false);

      expect(hasAccess(permissions, KEY_ORG_SETTINGS, { isOrgOwner: true })).toBe(true);
    });

    it('hasAccess: requireFullAccess keys require fullAccess=true', () => {
      const permissionsNoFull = makePermissionsPayload({ fullAccess: false });
      const permissionsFull = makePermissionsPayload({ fullAccess: true });

      expect(hasAccess(permissionsNoFull, KEY_ORG_USERS)).toBe(false);

      expect(hasAccess(permissionsFull, KEY_ORG_USERS)).toBe(true);
    });
  });

  describe('infer', () => {
    it('returns [] when there are no permissions', () => {
      const keys = inferAccessKeysFromPermissions({ club: [], org: [] });

      expect(keys).toEqual([]);
    });

    it('infers from a single club permission (and expands deps explicitly)', () => {
      const keys = inferAccessKeysFromPermissions({ club: [ClubPermissions.DeviceRead], org: [] });

      expect(keys).toEqual([KEY_ORG_BASE, KEY_CLUB_BASE]);
    });

    it('infers from a single org permission (and expands deps explicitly)', () => {
      const keys = inferAccessKeysFromPermissions({
        club: [],
        org: [OrgPermissions.PlayerGroupRead],
      });

      expect(keys).toEqual([KEY_ORG_BASE]);
    });
  });

  describe('selection', () => {
    it('selectAccessKey: adds only the key (deps are applied when resolving permissions)', () => {
      const next = selectAccessKey([], KEY_CLUB_CATALOG);

      expect(next).toEqual([KEY_CLUB_CATALOG]);
    });

    it('unselectAccessKey: removes only the key (no cascading)', () => {
      const reverse = getReverseDependencies();

      expect(reverse.get(KEY_CLUB_BASE)).toContain(KEY_CLUB_CATALOG);

      const selected = selectAccessKey([], KEY_CLUB_CATALOG);
      const next = unselectAccessKey(selected, KEY_CLUB_CATALOG);

      expect(next).toEqual([]);
    });
  });
});
