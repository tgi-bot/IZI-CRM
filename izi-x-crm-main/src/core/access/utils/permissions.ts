import type {
  ClubPermissions,
  ClubPermissions as ClubPermissionType,
  OrgPermissions,
  OrgPermissions as OrgPermissionType,
  UserPermissionsPayload,
} from '@graphql/generated/graphql';
import castArray from 'lodash/castArray';
import uniq from 'lodash/uniq';
import { ACCESS_CONFIG } from '../configs/config';
import type { AccessKey } from '../configs/config';
import type { AccessKeyConfig } from '../configs/config';
import { CLUB_PERMISSION_OWNER, ORG_PERMISSION_OWNER } from '../configs/permissionOwner';

const addAll = <T>(set: Set<T>, items: readonly T[]): void => {
  items.forEach((item) => set.add(item));
};

/** Normalize input into a unique array of access keys. */
export const normalizeAccessKeys = (input?: AccessKey | readonly AccessKey[]): AccessKey[] => {
  if (!input) return [];

  return uniq(castArray(input));
};

/** Get config for a key (throws if config is missing). */
export const getAccessKeyConfig = (key: AccessKey): AccessKeyConfig => {
  const config = ACCESS_CONFIG[key];

  if (!config) throw new Error(`Unknown access key: ${key}`);

  return config;
};

/**
 * Expands selected keys to include all dependencies (dependsOn) transitively.
 *
 * Notes:
 * - returns a deterministic order: dependencies first, then the key itself
 * - does NOT try to minimize the resulting set
 */
export function expandAccessKeys(keys: readonly AccessKey[]): AccessKey[] {
  const result: AccessKey[] = [];
  const visited = new Set<AccessKey>();

  const visit = (k: AccessKey) => {
    if (visited.has(k)) return;
    visited.add(k);

    const cfg = getAccessKeyConfig(k);

    (cfg.dependsOn ?? []).forEach(visit);

    result.push(k);
  };

  keys.forEach(visit);

  return result;
}

/** Build reverse dependency index: key -> keys that depend on it. */
export function getReverseDependencies(): ReadonlyMap<AccessKey, readonly AccessKey[]> {
  const rev = new Map<AccessKey, AccessKey[]>();

  for (const key of Object.keys(ACCESS_CONFIG) as AccessKey[]) {
    for (const dep of ACCESS_CONFIG[key].dependsOn ?? []) {
      const list = rev.get(dep) ?? [];

      list.push(key);
      rev.set(dep, list);
    }
  }

  return rev;
}

/**
 * Selection helper for Roles UI.
 *
 * Behavior:
 * - selecting/unselecting only affects the clicked key; dependencies are applied when resolving permissions
 */
export function selectAccessKey(selected: readonly AccessKey[], key: AccessKey): AccessKey[] {
  return uniq([...normalizeAccessKeys(selected), key]);
}

/** Remove a key from selection (does not cascade to dependents). */
export function unselectAccessKey(selected: readonly AccessKey[], key: AccessKey): AccessKey[] {
  return normalizeAccessKeys(selected).filter((k) => k !== key);
}

/**
 * Conservative inference for legacy/broken roles.
 *
 * Rules:
 * - we only infer keys that have at least one DIRECT permission present (via permissionOwner maps)
 * - then we expand the set to include all dependencies explicitly
 *
 * WHY: we must never "upgrade" a role to a higher-level key just because its dependency chain
 * covers many permissions (that would add new permissions on save).
 */
export function inferAccessKeysFromPermissions(input: {
  club: readonly ClubPermissions[];
  org: readonly OrgPermissions[];
}): AccessKey[] {
  const owners = new Set<AccessKey>();

  input.club.forEach((p) => owners.add(CLUB_PERMISSION_OWNER[p]));
  input.org.forEach((p) => owners.add(ORG_PERMISSION_OWNER[p]));

  if (owners.size === 0) return [];

  // Make dependencies explicit so removing a "big" key doesn't drop its base keys.
  return expandAccessKeys(Array.from(owners));
}

function buildPermsByOwner<M extends Readonly<Record<PropertyKey, AccessKey>>>(
  ownerMap: M
): ReadonlyMap<AccessKey, ReadonlyArray<keyof M>> {
  type P = keyof M;
  const byOwner = new Map<AccessKey, P[]>();

  (Object.entries(ownerMap) as [P, AccessKey][]).forEach(([perm, owner]) => {
    const list = byOwner.get(owner) ?? [];

    list.push(perm);
    byOwner.set(owner, list);
  });

  return byOwner;
}

const CLUB_PERMS_BY_OWNER: ReadonlyMap<AccessKey, readonly ClubPermissionType[]> =
  buildPermsByOwner(CLUB_PERMISSION_OWNER);

const ORG_PERMS_BY_OWNER: ReadonlyMap<AccessKey, readonly OrgPermissionType[]> =
  buildPermsByOwner(ORG_PERMISSION_OWNER);

/**
 * Permissions directly owned by a single key (WITHOUT dependencies).
 * Used by Roles UI for "indeterminate" (broken roles).
 */
export function getDirectOwnedPermissions(key: AccessKey): {
  club: readonly ClubPermissionType[];
  org: readonly OrgPermissionType[];
} {
  return {
    club: CLUB_PERMS_BY_OWNER.get(key) ?? [],
    org: ORG_PERMS_BY_OWNER.get(key) ?? [],
  };
}

/**
 * Permissions a user must have to satisfy a set of access keys.
 *
 * Semantics: an access key requires all permissions owned by itself and all of its dependencies.
 */
export function resolveRequiredPermissions(keys: readonly AccessKey[]): {
  club: ClubPermissionType[];
  org: OrgPermissionType[];
} {
  const closure = expandAccessKeys(keys);

  const club = new Set<ClubPermissionType>();
  const org = new Set<OrgPermissionType>();

  closure.forEach((k) => {
    addAll(club, CLUB_PERMS_BY_OWNER.get(k) ?? []);
    addAll(org, ORG_PERMS_BY_OWNER.get(k) ?? []);
  });

  return { club: Array.from(club), org: Array.from(org) };
}

/** Check that a user has all required club/org permissions. */
export function hasAllPermissions(
  permissions: UserPermissionsPayload | null,
  required: { club?: readonly ClubPermissionType[]; org?: readonly OrgPermissionType[] }
): boolean {
  if (!permissions) return false;
  if (permissions.fullAccess) return true;

  const userClub = new Set(permissions.clubPermissions ?? []);
  const userOrg = new Set(permissions.orgPermissions ?? []);

  const clubOk = required.club ? required.club.every((p) => userClub.has(p)) : true;
  const orgOk = required.org ? required.org.every((p) => userOrg.has(p)) : true;

  return clubOk && orgOk;
}

/** High-level access check with key gates (ownerOnly/requireFullAccess) + permission closure. */
export function hasAccess(
  permissions: UserPermissionsPayload | null,
  access: AccessKey | readonly AccessKey[],
  options?: { mode?: 'all' | 'any'; isOrgOwner?: boolean }
): boolean {
  const keys = normalizeAccessKeys(access);
  const isOrgOwner = options?.isOrgOwner ?? false;

  const passesKeyGates = (key: AccessKey) => {
    const cfg = ACCESS_CONFIG[key];

    if (cfg?.ownerOnly === true && !isOrgOwner) return false;
    if (cfg?.requireFullAccess === true && !(permissions?.fullAccess ?? false)) return false;

    return true;
  };

  if ((options?.mode ?? 'all') === 'any') {
    return keys.some((key) => {
      if (!passesKeyGates(key)) return false;
      const required = resolveRequiredPermissions([key]);

      return hasAllPermissions(permissions, required);
    });
  }

  // AND mode: any gate failure fails access (since all keys must be satisfied).
  if (!keys.every(passesKeyGates)) return false;

  const required = resolveRequiredPermissions(keys);

  return hasAllPermissions(permissions, required);
}
