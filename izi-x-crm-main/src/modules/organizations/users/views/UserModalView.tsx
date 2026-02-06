import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Edit2, Plus, ShieldCheck, User, X } from 'lucide-react';
import { Input, Tag } from 'antd';
import {
  SystemUserRole,
  type RoleAssignment,
  type RoleFieldsFragment,
  type ClubBasicFieldsFragment,
} from '@graphql/generated/graphql';
import {
  AppLoading,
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
  Select,
  formatEnumLabel,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import type { UserFormState } from '../hooks/useUserModal';

type UserFormValues = Omit<UserFormState, 'errors'>;

export interface UserModalViewProps {
  isOpen: boolean;
  isSaving: boolean;
  loadingData: boolean;
  values: UserFormValues;
  errors: {
    email?: string;
    roleAssignments?: string;
  };
  validate: () =>
    | { ok: true }
    | { ok: false; errors: { email?: string; roleAssignments?: string } };
  handlers: {
    onClose: () => void;
    setField: <K extends keyof UserFormState>(key: K) => (value: UserFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  roles: RoleFieldsFragment[];
  clubs: ClubBasicFieldsFragment[];
  editingUser: { user: { email: string } } | null;
}
export function UserModalView(props: UserModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number | boolean>) =>
    intl.formatMessage({ id }, values);

  const dialogContentRef = useRef<HTMLDivElement>(null);

  const [isAddingRole, setIsAddingRole] = useState(false);
  const [editingRoleIndex, setEditingRoleIndex] = useState<number | null>(null);
  const [newRoleId, setNewRoleId] = useState<string>('');
  const [newRoleClubIds, setNewRoleClubIds] = useState<string[]>([]);

  const isEditMode = !!props.editingUser;
  const isDisabled = props.isSaving || isEditMode;

  const clubOptions = useMemo(
    () => props.clubs.map((club) => ({ label: club.name, value: club.id })),
    [props.clubs]
  );

  // Get already selected role IDs (excluding the one being edited)
  const selectedRoleIds = useMemo(() => {
    if (editingRoleIndex !== null) {
      return props.values.roleAssignments
        .map((a, idx) => (idx !== editingRoleIndex ? a.roleId : null))
        .filter((id): id is string => id !== null);
    }

    return props.values.roleAssignments.map((a) => a.roleId);
  }, [props.values.roleAssignments, editingRoleIndex]);

  const availableRoles = useMemo(() => {
    return props.roles.filter((role) => !selectedRoleIds.includes(role.id));
  }, [props.roles, selectedRoleIds]);

  const handleAddRole = () => {
    if (!newRoleId) return;

    const newAssignment: RoleAssignment = {
      roleId: newRoleId,
      clubIds: newRoleClubIds,
    };

    if (editingRoleIndex !== null) {
      const updated = [...props.values.roleAssignments];

      updated[editingRoleIndex] = newAssignment;
      props.handlers.setField('roleAssignments')(updated);
      setEditingRoleIndex(null);
    } else {
      props.handlers.setField('roleAssignments')([...props.values.roleAssignments, newAssignment]);
    }

    setNewRoleId('');
    setNewRoleClubIds([]);
    setIsAddingRole(false);
  };

  const handleRemoveRole = (index: number) => {
    props.handlers.setField('roleAssignments')(
      props.values.roleAssignments.filter((_, i) => i !== index)
    );
  };

  const handleStartEditRole = (index: number) => {
    const assignment = props.values.roleAssignments[index];

    setEditingRoleIndex(index);
    setIsAddingRole(true);
    setNewRoleId(assignment.roleId);
    setNewRoleClubIds(assignment.clubIds ?? []);
  };

  const handleCancelAddRole = () => {
    setIsAddingRole(false);
    setEditingRoleIndex(null);
    setNewRoleId('');
    setNewRoleClubIds([]);
  };

  // Initialize isAddingRole when modal opens for create mode
  useEffect(() => {
    if (props.isOpen && !props.editingUser && props.values.roleAssignments.length === 0) {
      setIsAddingRole(true);
    }
  }, [props.isOpen, props.editingUser, props.values.roleAssignments.length]);

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[600px] p-0 max-h-[90vh] flex flex-col"
      >
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <User size={24} />
            </div>
            <div>
              <DialogTitle>
                {isEditMode ? t('users.modal.editTitle') : t('users.modal.createTitle')}
              </DialogTitle>
              <DialogDescription>{t('users.modal.description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {props.loadingData ? (
          <AppLoading fullscreen={false} />
        ) : (
          <div className="px-6 pb-4 space-y-6 overflow-y-auto flex-1">
            <FieldSet>
              <FieldLegend>{t('users.form.basicInfoLegend')}</FieldLegend>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="user-email">{t('users.form.emailLabel')}</FieldLabel>
                  <Input
                    id="user-email"
                    type="email"
                    value={props.values.email}
                    onChange={(e) => props.handlers.setField('email')(e.target.value)}
                    placeholder={t('users.form.emailPlaceholder')}
                    required
                    disabled={isDisabled}
                    status={props.errors.email ? 'error' : undefined}
                  />
                  {props.errors.email && <FieldError>{props.errors.email}</FieldError>}
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend>{t('users.form.roleAssignmentsLegend')}</FieldLegend>
              {props.errors.roleAssignments && (
                <FieldError className="mb-2">{props.errors.roleAssignments}</FieldError>
              )}
              <FieldGroup>
                {props.values.roleAssignments.map((assignment, index) => {
                  const role = props.roles.find((r) => r.id === assignment.roleId);
                  const roleName =
                    role?.name ||
                    formatEnumLabel(intl, SystemUserRole, role?.code, t('roles.system.unnamed'));
                  const isEditingThisRole = editingRoleIndex === index;

                  return (
                    <Fragment key={index}>
                      <Card>
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <ShieldCheck size={16} className="text-primary" />
                              <span className="text-sm font-medium">{roleName}</span>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleStartEditRole(index)}
                                className="h-7 w-7"
                                disabled={props.isSaving || isEditingThisRole}
                              >
                                <Edit2 size={12} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleRemoveRole(index)}
                                className="h-7 w-7 text-destructive"
                                disabled={props.isSaving || isEditingThisRole}
                              >
                                <X size={12} />
                              </Button>
                            </div>
                          </div>

                          {!isEditingThisRole &&
                            assignment.clubIds &&
                            assignment.clubIds.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {assignment.clubIds.map((clubId) => {
                                  const club = props.clubs.find((c) => c.id === clubId);

                                  return (
                                    <Tag key={clubId} className="text-xs">
                                      {club?.name || clubId}
                                    </Tag>
                                  );
                                })}
                              </div>
                            )}
                        </CardContent>
                      </Card>

                      {isEditingThisRole && (
                        <Card>
                          <CardContent className="p-3 space-y-3">
                            <Field>
                              <FieldLabel htmlFor={`edit-role-${index}`}>
                                {t('users.form.roleLabel')}
                              </FieldLabel>
                              <Select
                                showSearch={{ optionFilterProp: 'label' }}
                                id={`edit-role-${index}`}
                                value={newRoleId || undefined}
                                onChange={setNewRoleId}
                                placeholder={t('users.form.rolePlaceholder')}
                                disabled={props.isSaving}
                                options={availableRoles.map((role) => ({
                                  value: role.id,
                                  label:
                                    role.name ||
                                    formatEnumLabel(
                                      intl,
                                      SystemUserRole,
                                      role.code,
                                      t('roles.system.unnamed')
                                    ),
                                }))}
                                style={{ width: '100%' }}
                              />
                            </Field>

                            <Field>
                              <FieldLabel>{t('users.form.clubsOptional')}</FieldLabel>
                              <Select
                                mode="multiple"
                                showSearch={{ optionFilterProp: 'label' }}
                                style={{ width: '100%' }}
                                options={clubOptions}
                                value={newRoleClubIds}
                                onChange={setNewRoleClubIds}
                                placeholder={t('users.form.clubsOptional')}
                                disabled={props.isSaving}
                                maxTagCount="responsive"
                              />
                              <FieldDescription>{t('users.form.clubsEmptyHint')}</FieldDescription>
                            </Field>

                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={handleCancelAddRole}
                                disabled={props.isSaving}
                              >
                                {t('users.actions.cancel')}
                              </Button>
                              <Button
                                type="button"
                                variant="brand"
                                onClick={handleAddRole}
                                disabled={props.isSaving || !newRoleId}
                              >
                                {t('users.actions.saveRole')}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </Fragment>
                  );
                })}

                {isAddingRole && editingRoleIndex === null && (
                  <Card>
                    <CardContent className="p-3 space-y-3">
                      <Field>
                        <FieldLabel htmlFor="new-role">{t('users.form.roleLabel')}</FieldLabel>
                        <Select
                          showSearch={{ optionFilterProp: 'label' }}
                          id="new-role"
                          value={newRoleId || undefined}
                          onChange={setNewRoleId}
                          placeholder={t('users.form.rolePlaceholder')}
                          disabled={props.isSaving}
                          options={availableRoles.map((role) => ({
                            value: role.id,
                            label:
                              role.name ||
                              formatEnumLabel(
                                intl,
                                SystemUserRole,
                                role.code,
                                t('roles.system.unnamed')
                              ),
                          }))}
                          style={{ width: '100%' }}
                        />
                      </Field>

                      <Field>
                        <FieldLabel>{t('users.form.clubsOptional')}</FieldLabel>
                        <Select
                          mode="multiple"
                          showSearch={{ optionFilterProp: 'label' }}
                          style={{ width: '100%' }}
                          options={clubOptions}
                          value={newRoleClubIds}
                          onChange={setNewRoleClubIds}
                          placeholder={t('users.form.clubsOptional')}
                          disabled={props.isSaving}
                          maxTagCount="responsive"
                        />
                        <FieldDescription>{t('users.form.clubsEmptyHint')}</FieldDescription>
                      </Field>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleCancelAddRole}
                          disabled={props.isSaving}
                        >
                          {t('users.actions.cancel')}
                        </Button>
                        <Button
                          type="button"
                          variant="brand"
                          onClick={handleAddRole}
                          disabled={props.isSaving || !newRoleId}
                        >
                          {t('users.actions.addRole')}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {!isAddingRole && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddingRole(true)}
                    disabled={props.isSaving}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('users.actions.addRole')}
                  </Button>
                )}
              </FieldGroup>
            </FieldSet>
          </div>
        )}

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={props.handlers.onClose}
              disabled={props.isSaving}
            >
              {t('users.actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={() => {
                const result = props.validate();

                if (result.ok) {
                  void props.handlers.onSave();
                }
              }}
              disabled={props.isSaving}
            >
              {props.isSaving ? t('common.loading') : t('users.actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
