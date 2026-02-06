import React from 'react';
import type { FC } from 'react';
import { useParams } from 'react-router-dom';
import { WidgetRuleFormView } from './views/WidgetRuleFormView';
import { useWidgetRuleForm } from './hooks/useWidgetRuleForm';

/**
 * WidgetRuleForm
 *
 * Page component rendered under `/clubs/:clubId/banners/*` for create/edit flows:
 * - /clubs/:clubId/banners/new
 * - /clubs/:clubId/banners/:ruleId
 */
export const WidgetRuleForm: FC = () => {
  const { ruleId } = useParams<{ ruleId?: string }>();

  const form = useWidgetRuleForm(ruleId);

  return <WidgetRuleFormView {...form} />;
};
