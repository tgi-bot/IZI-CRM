import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useSuspenseQuery, useQuery, skipToken } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateScreensaverRuleDocument,
  GetScreensaverRuleDocument,
  UpdateScreensaverRuleDocument,
  GetDevicesDocument,
  ScreensaverRuleFieldsFragmentDoc,
  DeviceFieldsFragmentDoc,
  type CreateScreensaverRuleMutation,
  type CreateScreensaverRuleMutationVariables,
  type GetScreensaverRuleQuery,
  type UpdateScreensaverRuleMutation,
  type UpdateScreensaverRuleMutationVariables,
  DeviceType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  validateScreensaverRuleForm,
  type ScreensaverRuleFormState,
} from '../utils/validateScreensaverRuleForm';

const INITIAL_FORM_STATE: ScreensaverRuleFormState = {
  name: '',
  scheduleId: null,
  targetDeviceIds: [],
  targetZoneIds: [],
  mediaIds: [],
  errors: {},
};

export function useScreensaverRuleForm(ruleId?: string) {
  const snackbar = useSnackbar();
  const navigate = useNavigate();
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const isEditMode = ruleId !== undefined && ruleId !== 'new';
  const { data: ruleQueryData } = useSuspenseQuery<GetScreensaverRuleQuery>(
    GetScreensaverRuleDocument,
    isEditMode && ruleId ? { variables: { id: ruleId } } : skipToken
  );
  const rule =
    isEditMode && ruleQueryData?.screensaverRule
      ? getFragmentData(ScreensaverRuleFieldsFragmentDoc, ruleQueryData.screensaverRule)
      : null;
  const { data: devicesData } = useQuery(GetDevicesDocument, {
    variables: {
      filters: {
        clubId,
        isDeleted: false,
        types: [DeviceType.Pc],
      },
    },
  });
  const devices = useMemo(() => {
    if (!devicesData?.devices?.items) return [];

    return devicesData.devices.items.map((item) => getFragmentData(DeviceFieldsFragmentDoc, item));
  }, [devicesData]);
  const [form, setForm] = useState<ScreensaverRuleFormState>(INITIAL_FORM_STATE);
  const [uploadedMediaUrls, setUploadedMediaUrls] = useState<Map<string, string>>(new Map());
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  useEffect(() => {
    if (rule) {
      setForm({
        name: rule.name ?? '',
        scheduleId: rule.scheduleId ?? null,
        targetDeviceIds: rule.targetDeviceIds ?? [],
        targetZoneIds: rule.targetZoneIds ?? [],
        mediaIds: rule.mediaIds ?? [],
        errors: {},
      });
    } else if (!isEditMode) {
      setForm(INITIAL_FORM_STATE);
    }
  }, [rule, isEditMode]);
  useEffect(() => {
    if (rule && devices.length > 0 && form.targetZoneIds.length > 0) {
      const zoneDeviceIds = new Set<string>();

      form.targetZoneIds.forEach((zoneId) => {
        devices.filter((d) => d.zoneId === zoneId).forEach((d) => zoneDeviceIds.add(d.id));
      });
      if (form.targetDeviceIds.some((id) => zoneDeviceIds.has(id))) {
        setForm((prev) => ({
          ...prev,
          targetDeviceIds: prev.targetDeviceIds.filter((id) => !zoneDeviceIds.has(id)),
        }));
      }
    }
  }, [rule, devices, form.targetZoneIds, form.targetDeviceIds]);
  const [createRule, { loading: createLoading }] = useMutation<
    CreateScreensaverRuleMutation,
    CreateScreensaverRuleMutationVariables
  >(CreateScreensaverRuleDocument, {
    refetchQueries: ['GetScreensaverRules'],
    awaitRefetchQueries: true,
  });
  const [updateRule, { loading: updateLoading }] = useMutation<
    UpdateScreensaverRuleMutation,
    UpdateScreensaverRuleMutationVariables
  >(UpdateScreensaverRuleDocument, {
    refetchQueries: ['GetScreensaverRules'],
    awaitRefetchQueries: true,
  });
  const loading = createLoading || updateLoading || isUploadingMedia;
  const setField =
    <K extends keyof ScreensaverRuleFormState>(key: K) =>
    (value: ScreensaverRuleFormState[K]) =>
      setForm((prev) => {
        const newErrors = { ...prev.errors };

        if (key !== 'errors') {
          if (key in newErrors) {
            newErrors[key as keyof typeof newErrors] = undefined;
          }

          if (key === 'targetDeviceIds' || key === 'targetZoneIds') {
            newErrors.targetDeviceIds = undefined;
            newErrors.targetZoneIds = undefined;
          }
        }

        return {
          ...prev,
          [key]: value,
          errors: newErrors,
        };
      });
  const validate = useCallback(() => {
    const result = validateScreensaverRuleForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const handleReorderMedia = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setForm((prev) => {
      const newMediaIds = [...prev.mediaIds];
      const [moved] = newMediaIds.splice(fromIndex, 1);

      newMediaIds.splice(toIndex, 0, moved);

      return {
        ...prev,
        mediaIds: newMediaIds,
      };
    });
  }, []);
  const save = useCallback(async () => {
    const validationResult = validate();

    if (!validationResult.ok) return;
    const devicesFromZones = new Set<string>();

    form.targetZoneIds.forEach((zoneId) => {
      devices.filter((d) => d.zoneId === zoneId).forEach((d) => devicesFromZones.add(d.id));
    });
    const input = {
      name: form.name.trim(),
      scheduleId: form.scheduleId!,
      targetDeviceIds: Array.from(new Set([...form.targetDeviceIds, ...devicesFromZones])),
      targetZoneIds: form.targetZoneIds,
      mediaIds: form.mediaIds,
    };

    if (isEditMode && ruleId) {
      await updateRule({ variables: { id: ruleId, input } });
      snackbar.success(
        intl.formatMessage({ id: 'screensavers.rule.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createRule({ variables: { input: { ...input, clubId } } });
      snackbar.success(
        intl.formatMessage({ id: 'screensavers.rule.create.success' }, { name: form.name.trim() })
      );
    }

    navigate('..', { relative: 'path' });
  }, [form, validate, isEditMode, ruleId, clubId, updateRule, createRule, intl, navigate, devices]);
  const onCancel = useCallback(() => {
    navigate('..', { relative: 'path' });
  }, [navigate]);
  const { errors, ...values } = form;
  const mediaById = useMemo(() => new Map(rule?.media?.map((m) => [m.id, m]) ?? []), [rule?.media]);

  return {
    values,
    errors,
    handlers: {
      setField,
      save,
      onCancel,
      onReorderMedia: handleReorderMedia,
      onUploadedMediaUrl: (mediaId: string, url: string) => {
        setUploadedMediaUrls((prev) => {
          const next = new Map(prev);

          next.set(mediaId, url);

          return next;
        });
      },
      setIsUploadingMedia,
    },
    validate,
    meta: {
      mode: isEditMode ? 'edit' : 'create',
      loading,
      mediaById,
      uploadedMediaUrls,
      isUploadingMedia,
    },
  };
}
