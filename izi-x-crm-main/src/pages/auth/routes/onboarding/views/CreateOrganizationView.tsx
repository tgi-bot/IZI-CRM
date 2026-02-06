import React from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Building2 } from 'lucide-react';
import { useIntl } from 'react-intl';
import { useTheme } from '@/src/core';
import { Button } from '@/src/components';
import { Input } from 'antd';
import { Field, FieldContent, FieldError, FieldLabel } from '@/src/components';

export interface CreateOrganizationViewProps {
  name: string;
  nameError: string | null;
  loading: boolean;
  hasOrganizations: boolean;
  onNameChange: (name: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
  onLogout: () => void | Promise<void>;
}
export function CreateOrganizationView({
  name,
  nameError,
  loading,
  hasOrganizations,
  onNameChange,
  onSubmit,
  onBack,
  onLogout,
}: CreateOrganizationViewProps): ReactNode {
  const intl = useIntl();
  const { isLightTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1
          className={`text-xs font-black uppercase tracking-[0.3em] ${
            isLightTheme ? 'text-slate-600' : 'text-slate-500'
          }`}
        >
          {intl.formatMessage({ id: 'create.title' })}
        </h1>
        <h2 className="text-3xl font-bold text-foreground">
          {intl.formatMessage({ id: 'create.subtitle' })}
        </h2>
        <p className="text-base text-foreground/80">
          {intl.formatMessage({ id: 'create.description' })}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          void onSubmit(e);
        }}
        className="space-y-4"
      >
        <Field>
          <FieldLabel htmlFor="org-name">
            {intl.formatMessage({ id: 'create.nameLabel' })}
          </FieldLabel>
          <FieldContent>
            <Input
              id="org-name"
              type="text"
              value={name}
              onChange={(e) => {
                onNameChange(e.target.value);
              }}
              status={nameError ? 'error' : undefined}
              placeholder={intl.formatMessage({ id: 'create.namePlaceholder' })}
              required
              autoFocus
              autoComplete="organization"
              prefix={<Building2 className="h-4 w-4" />}
            />
            {nameError && <FieldError>{nameError}</FieldError>}
          </FieldContent>
        </Field>

        <Button type="submit" variant="brand" size="lg" className="w-full" loading={loading}>
          <Building2 className="h-4 w-4" />
          {intl.formatMessage({ id: 'create.submit' })}
        </Button>

        {hasOrganizations ? (
          <Button
            type="button"
            variant="link"
            className="w-full"
            onClick={onBack}
            disabled={loading}
          >
            {intl.formatMessage({ id: 'create.back' })}
          </Button>
        ) : (
          <Button
            type="button"
            variant="link"
            className="w-full"
            onClick={onLogout}
            disabled={loading}
          >
            {intl.formatMessage({ id: 'create.logout' })}
          </Button>
        )}
      </form>
    </div>
  );
}
