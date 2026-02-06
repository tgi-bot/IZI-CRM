import React, { useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Input, Checkbox } from 'antd';
import { useIntl } from 'react-intl';
import { ShieldCheck } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from '@/src/components';
import type { RoleFormState } from '../hooks/useRoleModal';
import type { AccessKey } from '@/src/core';
import {
  selectAccessKey,
  unselectAccessKey,
  getDirectOwnedPermissions,
  resolveRequiredPermissions,
} from '@/src/core';
import type { ClubPermissions, OrgPermissions } from '@graphql/generated/graphql';
import { CLUB_ACCESS_GROUPS, ORG_ACCESS_GROUPS } from '../constants/accessGroups';

type DisabledAccessGroupItem = { type: 'disabled'; titleKey: MessageKey; hintKey?: MessageKey };
type AccessKeyGroupItem = { key: MessageKey; hintKey?: MessageKey };

function isDisabledAccessGroupItem(
  item: DisabledAccessGroupItem | AccessKeyGroupItem
): item is DisabledAccessGroupItem {
  return 'type' in item && item.type === 'disabled';
}

function GroupTitle(props: {
  titleKey: MessageKey;
  hintKey?: MessageKey;
  t: (id: MessageKey) => string;
}): ReactNode {
  return (
    <div className="space-y-0.5 mb-2">
      <div className="text-sm font-medium">{props.t(props.titleKey)}</div>
      {props.hintKey ? (
        <div className="text-xs text-muted-foreground">{props.t(props.hintKey)}</div>
      ) : null}
    </div>
  );
}

function DisabledItemRow(props: {
  titleKey: MessageKey;
  hintKey?: MessageKey;
  t: (id: MessageKey) => string;
}): ReactNode {
  return (
    <label className="flex items-start gap-2 select-none cursor-not-allowed opacity-60">
      <Checkbox checked={false} disabled={true} />
      <div className="min-w-0">
        <div className="text-sm text-muted-foreground">{props.t(props.titleKey)}</div>
        {props.hintKey ? (
          <div className="text-xs text-muted-foreground">{props.t(props.hintKey)}</div>
        ) : null}
      </div>
    </label>
  );
}

function AccessKeyItemRow(props: {
  labelKey: MessageKey;
  hintKey?: MessageKey;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  t: (id: MessageKey) => string;
}): ReactNode {
  const withHint = Boolean(props.hintKey);

  return (
    <label
      className={`flex gap-2 cursor-pointer select-none ${withHint ? 'items-start' : 'items-center'}`}
    >
      <Checkbox
        checked={props.checked}
        indeterminate={props.indeterminate}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <div className="min-w-0">
        <div className="text-sm">{props.t(props.labelKey)}</div>
        {props.hintKey ? (
          <div className="text-xs text-muted-foreground">{props.t(props.hintKey)}</div>
        ) : null}
      </div>
    </label>
  );
}

export interface RoleModalViewProps {
  isOpen: boolean;
  readOnly: boolean;
  mode: 'create' | 'edit';
  isSaving: boolean;
  values: Omit<RoleFormState, 'errors'>;
  errors: RoleFormState['errors'];
  options?: {
    rolePermissions?: { club: readonly ClubPermissions[]; org: readonly OrgPermissions[] } | null;
  };
  handlers: {
    onClose: () => void;
    setField: <K extends keyof RoleFormState>(key: K) => (value: RoleFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: RoleFormState['errors'] };
}
export function RoleModalView(props: RoleModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number | boolean>) =>
    intl.formatMessage({ id }, values);

  const fullAccessId = 'role-full-access';

  const selectedKeys = useMemo(
    () => new Set<AccessKey>(props.values.accessKeys),
    [props.values.accessKeys]
  );

  const rolePerms = props.options?.rolePermissions ?? null;
  const roleClubSet = useMemo(
    () => (rolePerms ? new Set<ClubPermissions>(rolePerms.club) : null),
    [rolePerms]
  );
  const roleOrgSet = useMemo(
    () => (rolePerms ? new Set<OrgPermissions>(rolePerms.org) : null),
    [rolePerms]
  );

  const normalizationInfo = useMemo(() => {
    if (props.mode !== 'edit') return null;
    if (!rolePerms || !roleClubSet || !roleOrgSet) return null;

    const draft = props.values.fullAccess
      ? { club: [] as ClubPermissions[], org: [] as OrgPermissions[] }
      : resolveRequiredPermissions(props.values.accessKeys);

    const draftClubSet = new Set<ClubPermissions>(draft.club ?? []);
    const draftOrgSet = new Set<OrgPermissions>(draft.org ?? []);

    const clubAdd = (draft.club ?? []).filter((p) => !roleClubSet.has(p)).length;
    const orgAdd = (draft.org ?? []).filter((p) => !roleOrgSet.has(p)).length;

    let clubRemove = 0;

    roleClubSet.forEach((p) => {
      if (!draftClubSet.has(p)) clubRemove += 1;
    });

    let orgRemove = 0;

    roleOrgSet.forEach((p) => {
      if (!draftOrgSet.has(p)) orgRemove += 1;
    });

    const hasChanges = clubAdd > 0 || clubRemove > 0 || orgAdd > 0 || orgRemove > 0;

    if (!hasChanges) return null;

    return { clubAdd, clubRemove, orgAdd, orgRemove };
  }, [
    props.mode,
    props.values.fullAccess,
    props.values.accessKeys,
    rolePerms,
    roleClubSet,
    roleOrgSet,
  ]);

  const getReadonlyCheckboxState = useCallback(
    (key: AccessKey): { checked: boolean; indeterminate: boolean } | null => {
      if (!props.readOnly) return null;
      if (!roleClubSet || !roleOrgSet) return null;

      // checked: has ALL permissions of the key + ALL permissions of its dependsOn chain
      const required = resolveRequiredPermissions([key]);
      const requiredClub = required.club ?? [];
      const requiredOrg = required.org ?? [];

      const hasAllClub = requiredClub.every((p) => roleClubSet.has(p));
      const hasAllOrg = requiredOrg.every((p) => roleOrgSet.has(p));
      const checked = hasAllClub && hasAllOrg;

      // indeterminate: has 1+ permissions of THIS key itself, but chain is incomplete
      const direct = getDirectOwnedPermissions(key);
      const hasAnyDirectClub = (direct.club ?? []).some((p) => roleClubSet.has(p));
      const hasAnyDirectOrg = (direct.org ?? []).some((p) => roleOrgSet.has(p));
      const indeterminate = !checked && (hasAnyDirectClub || hasAnyDirectOrg);

      return { checked, indeterminate };
    },
    [props.readOnly, roleClubSet, roleOrgSet]
  );

  const toggleAccessKey = useCallback(
    (key: AccessKey, checked: boolean) => {
      if (props.readOnly) return;
      const current = props.values.accessKeys;
      const next = checked ? selectAccessKey(current, key) : unselectAccessKey(current, key);

      props.handlers.setField('accessKeys')(next);
    },
    [props]
  );

  const handleSave = () => {
    if (props.readOnly) return;
    const result = props.validate();

    if (!result.ok) return;
    void props.handlers.onSave();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <ShieldCheck size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('modal.createTitle')
                  : props.readOnly
                    ? t('modal.viewTitle')
                    : t('modal.editTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.readOnly ? t('modal.viewDescription') : t('modal.editDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="px-6 pb-4">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>
                    {t('modal.fields.name')} <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      value={props.values.name}
                      onChange={(e) => props.handlers.setField('name')(e.target.value)}
                      placeholder={t('modal.fields.namePlaceholder')}
                      disabled={props.readOnly}
                      status={props.errors.name ? 'error' : undefined}
                    />
                    {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
                  </FieldContent>
                </Field>

                <Field>
                  <Card className="bg-muted/20">
                    <CardContent className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={fullAccessId}
                          checked={props.values.fullAccess}
                          onChange={(e) => {
                            const checked = e.target.checked;

                            props.handlers.setField('fullAccess')(checked);
                            if (checked) props.handlers.setField('accessKeys')([]);
                          }}
                          disabled={props.readOnly}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex-1 min-w-0">
                          <FieldLabel htmlFor={fullAccessId} className="mb-0">
                            {t('modal.fields.fullAccess')}
                          </FieldLabel>
                          <label
                            htmlFor={fullAccessId}
                            className="block text-sm text-muted-foreground cursor-pointer"
                          >
                            {t('modal.fields.fullAccessHint')}
                          </label>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6 space-y-6">
            {normalizationInfo && (
              <Card className="border-amber-200 bg-amber-50">
                <CardContent className="px-4 py-3">
                  <div className="text-sm font-medium text-amber-900">
                    {t('permissions.brokenState.normalizationTitle')}
                  </div>
                  <div className="text-sm text-amber-900/80">
                    {t('permissions.brokenState.normalizationHint', normalizationInfo)}
                  </div>
                </CardContent>
              </Card>
            )}

            {props.values.fullAccess ? (
              <Card>
                <CardContent className="px-4 py-3">
                  <p className="text-sm text-muted-foreground">
                    {t('modal.descriptionFullAccess')}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <FieldSet>
                  <FieldLegend>{t('modal.permissions.club')}</FieldLegend>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('modal.permissions.clubHint')}
                  </p>

                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        {CLUB_ACCESS_GROUPS.map((group) => (
                          <div key={group.titleKey}>
                            <GroupTitle titleKey={group.titleKey} hintKey={group.hintKey} t={t} />
                            <div className="space-y-2">
                              {group.items.map((item) => {
                                if (isDisabledAccessGroupItem(item)) return null;

                                const readonlyState = getReadonlyCheckboxState(item.key);
                                const checked =
                                  readonlyState?.checked ?? selectedKeys.has(item.key);
                                const indeterminate = readonlyState?.indeterminate ?? false;

                                return (
                                  <AccessKeyItemRow
                                    key={item.key}
                                    labelKey={item.key}
                                    hintKey={item.hintKey}
                                    checked={checked}
                                    indeterminate={indeterminate}
                                    disabled={props.readOnly}
                                    onChange={(checkedNext) =>
                                      toggleAccessKey(item.key, checkedNext)
                                    }
                                    t={t}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </FieldSet>

                <FieldSet>
                  <FieldLegend>{t('modal.permissions.organization')}</FieldLegend>
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('modal.permissions.organizationHint')}
                  </p>

                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        {ORG_ACCESS_GROUPS.map((group) => (
                          <div key={group.titleKey}>
                            <GroupTitle titleKey={group.titleKey} hintKey={group.hintKey} t={t} />
                            <div className="space-y-2">
                              {group.items.map((item) => {
                                if (isDisabledAccessGroupItem(item)) {
                                  return (
                                    <DisabledItemRow
                                      key={item.titleKey}
                                      titleKey={item.titleKey}
                                      hintKey={item.hintKey}
                                      t={t}
                                    />
                                  );
                                }

                                const readonlyState = getReadonlyCheckboxState(item.key);
                                const checked =
                                  readonlyState?.checked ?? selectedKeys.has(item.key);
                                const indeterminate = readonlyState?.indeterminate ?? false;

                                return (
                                  <AccessKeyItemRow
                                    key={item.key}
                                    labelKey={item.key}
                                    hintKey={item.hintKey}
                                    checked={checked}
                                    indeterminate={indeterminate}
                                    disabled={props.readOnly}
                                    onChange={(checkedNext) =>
                                      toggleAccessKey(item.key, checkedNext)
                                    }
                                    t={t}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </FieldSet>
              </>
            )}
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {t('actions.cancel')}
            </Button>

            {!props.readOnly && (
              <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
                {props.isSaving ? t('common.loading') : t('modal.actions.save')}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
