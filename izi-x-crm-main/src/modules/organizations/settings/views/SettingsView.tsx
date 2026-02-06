import * as React from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Input } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
  DangerZone,
  Card,
  CardContent,
} from '@/src/components';
import type { SettingsFormState } from '../hooks/useSettingsForm';
import type { GetOrganizationsQuery } from '@graphql/generated/graphql';

type Organization = GetOrganizationsQuery['organizations']['items'][0];

export interface SettingsViewProps {
  values: SettingsFormState;
  handlers: {
    setField: <K extends keyof SettingsFormState>(key: K) => (value: SettingsFormState[K]) => void;
    save: () => void | Promise<void>;
    cancel: () => void;
  };
  meta: {
    hasChanges: boolean;
    loading: boolean;
    error: string | null;
    organizationName: string | undefined;
    isLoadingOrganization: boolean;
  };
  organization: Organization | undefined;
  deleteHook: {
    isOpen: boolean;
    onOpen: (org: Organization) => void;
    onClose: () => void;
    onSubmit: () => void | Promise<void>;
    loading: boolean;
    deletingOrganization: Organization | null;
  };
}
export function SettingsView(props: SettingsViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleSave = () => {
    if (props.meta.loading || props.meta.isLoadingOrganization || !props.meta.hasChanges) {
      return;
    }

    void props.handlers.save();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (
      e.key === 'Enter' &&
      props.meta.hasChanges &&
      !props.meta.loading &&
      !props.meta.isLoadingOrganization
    ) {
      handleSave();
    }
  };

  return (
    <div className="space-y-12">
      <Card>
        <CardContent className="p-6">
          <FieldSet>
            <FieldLegend>{t('sections.generalInfo.title')}</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="org-name">
                  {t('sections.generalInfo.orgName.label')}
                </FieldLabel>
                <Input
                  id="org-name"
                  value={props.values.name}
                  onChange={(e) => props.handlers.setField('name')(e.target.value)}
                  placeholder={
                    props.meta.isLoadingOrganization
                      ? t('loading.organization')
                      : t('sections.generalInfo.orgName.placeholder')
                  }
                  disabled={props.meta.loading || props.meta.isLoadingOrganization}
                  onKeyDown={handleKeyDown}
                />
                {props.meta.error && (
                  <p className="text-sm text-red-600 dark:text-red-400 mt-1">{props.meta.error}</p>
                )}
              </Field>
            </FieldGroup>

            {(props.meta.hasChanges || props.meta.loading) && (
              <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button
                  variant="outline"
                  onClick={props.handlers.cancel}
                  disabled={props.meta.loading || props.meta.isLoadingOrganization}
                >
                  {t('actions.cancel')}
                </Button>
                <Button
                  variant="brand"
                  onClick={handleSave}
                  disabled={
                    !props.values.name.trim() ||
                    props.meta.loading ||
                    props.meta.isLoadingOrganization
                  }
                >
                  {props.meta.loading ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      {t('common.loading')}
                    </>
                  ) : (
                    t('clubs.form.save')
                  )}
                </Button>
              </div>
            )}
          </FieldSet>
        </CardContent>
      </Card>

      <DangerZone
        title={t('sections.dangerZone.title')}
        description={t('sections.dangerZone.description')}
        actions={[
          {
            title: t('sections.dangerZone.deleteOrg'),
            description: t('sections.dangerZone.deleteDescription'),
            buttonText: t('sections.dangerZone.deleteOrg'),
            onAction: () => {
              if (props.organization) {
                props.deleteHook.onOpen(props.organization);
              }
            },
            disabled: props.meta.isLoadingOrganization || props.deleteHook.loading,
            loading: props.deleteHook.loading,
          },
        ]}
      />
    </div>
  );
}
