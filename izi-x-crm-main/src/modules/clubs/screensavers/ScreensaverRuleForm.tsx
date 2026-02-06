import React from 'react';
import type { FC } from 'react';
import { useParams } from 'react-router-dom';
import { ScreensaverRuleFormView } from './views/ScreensaverRuleFormView';
import { useScreensaverRuleForm } from './hooks/useScreensaverRuleForm';

/**
 * ScreensaverRuleForm
 *
 * Page component rendered under `/clubs/:clubId/screensavers/*` for create/edit flows:
 * - /clubs/:clubId/screensavers/new
 * - /clubs/:clubId/screensavers/:ruleId
 */
export const ScreensaverRuleForm: FC = () => {
  const { ruleId } = useParams<{ ruleId?: string }>();

  const form = useScreensaverRuleForm(ruleId);

  return <ScreensaverRuleFormView {...form} />;
};
