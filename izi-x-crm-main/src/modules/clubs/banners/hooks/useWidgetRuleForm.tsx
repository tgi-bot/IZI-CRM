import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useSuspenseQuery, useQuery, skipToken } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateWidgetRuleDocument,
  GetWidgetRuleDocument,
  UpdateWidgetRuleDocument,
  GetDevicesDocument,
  WidgetRuleFieldsFragmentDoc,
  DeviceFieldsFragmentDoc,
  type CreateWidgetRuleMutation,
  type CreateWidgetRuleMutationVariables,
  type GetWidgetRuleQuery,
  type UpdateWidgetRuleMutation,
  type UpdateWidgetRuleMutationVariables,
  DeviceType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  validateWidgetRuleForm,
  type WidgetRuleFormState,
  type WidgetFreeSlotState,
  WidgetSlotType,
} from '../utils/validateWidgetRuleForm';

const INITIAL_FORM_STATE: WidgetRuleFormState = {
  name: '',
  scheduleId: null,
  targetDeviceIds: [],
  targetZoneIds: [],
  slots: {
    free: [
      { index: 0, mediaIds: [] },
      { index: 1, mediaIds: [] },
      { index: 2, mediaIds: [] },
    ],
    busyMediaIds: [],
    rotationSeconds: 7,
  },
  errors: {},
};

export function useWidgetRuleForm(ruleId?: string) {
  const snackbar = useSnackbar();
  const navigate = useNavigate();
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const isEditMode = ruleId !== undefined && ruleId !== 'new';

  const { data: ruleQueryData } = useSuspenseQuery<GetWidgetRuleQuery>(
    GetWidgetRuleDocument,
    isEditMode && ruleId ? { variables: { id: ruleId } } : skipToken
  );

  const rule =
    isEditMode && ruleQueryData?.widgetRule
      ? getFragmentData(WidgetRuleFieldsFragmentDoc, ruleQueryData.widgetRule)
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

  const [form, setForm] = useState<WidgetRuleFormState>(INITIAL_FORM_STATE);
  const [uploadedMediaUrls, setUploadedMediaUrls] = useState<Map<string, string>>(new Map());
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  useEffect(() => {
    if (rule) {
      const freeSlots: WidgetFreeSlotState[] = [
        { index: 0, mediaIds: [] },
        { index: 1, mediaIds: [] },
        { index: 2, mediaIds: [] },
      ];

      rule.slots?.free?.forEach((slot) => {
        if (slot.index >= 0 && slot.index <= 2) {
          freeSlots[slot.index] = { index: slot.index, mediaIds: slot.mediaIds ?? [] };
        }
      });

      setForm({
        name: rule.name ?? '',
        scheduleId: rule.scheduleId ?? null,
        targetDeviceIds: rule.targetDeviceIds ?? [],
        targetZoneIds: rule.targetZoneIds ?? [],
        slots: {
          free: freeSlots,
          busyMediaIds: rule.slots?.busyMediaIds ?? [],
          rotationSeconds: rule.slots?.rotationSeconds ?? 7,
        },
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
    CreateWidgetRuleMutation,
    CreateWidgetRuleMutationVariables
  >(CreateWidgetRuleDocument, {
    refetchQueries: ['GetWidgetRules'],
    awaitRefetchQueries: true,
  });

  const [updateRule, { loading: updateLoading }] = useMutation<
    UpdateWidgetRuleMutation,
    UpdateWidgetRuleMutationVariables
  >(UpdateWidgetRuleDocument, {
    refetchQueries: ['GetWidgetRules'],
    awaitRefetchQueries: true,
  });

  const loading = createLoading || updateLoading || isUploadingMedia;

  const setField =
    <K extends keyof WidgetRuleFormState>(key: K) =>
    (value: WidgetRuleFormState[K]) =>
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

          if (key === 'slots') {
            newErrors.slots = undefined;
            newErrors.rotationSeconds = undefined;
          }
        }

        return {
          ...prev,
          [key]: value,
          errors: newErrors,
        };
      });

  const validate = useCallback(() => {
    const result = validateWidgetRuleForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  const setFreeSlotMediaIds = useCallback((slotIndex: number, mediaIds: string[]) => {
    setForm((prev) => {
      const updatedFree = [...prev.slots.free];
      const slot = updatedFree[slotIndex];

      if (!slot) return prev;
      updatedFree[slotIndex] = { ...slot, mediaIds };

      return { ...prev, slots: { ...prev.slots, free: updatedFree } };
    });
  }, []);

  const setBusySlotMediaIds = useCallback((mediaIds: string[]) => {
    setForm((prev) => ({ ...prev, slots: { ...prev.slots, busyMediaIds: mediaIds } }));
  }, []);

  const save = useCallback(async () => {
    const validationResult = validateWidgetRuleForm(form, intl);

    if (validationResult.ok === false) {
      setForm((prev) => ({ ...prev, errors: validationResult.errors }));

      return;
    }

    const devicesFromZones = new Set<string>();

    form.targetZoneIds.forEach((zoneId) => {
      devices.filter((d) => d.zoneId === zoneId).forEach((d) => devicesFromZones.add(d.id));
    });

    const input = {
      name: form.name.trim(),
      scheduleId: form.scheduleId!,
      targetDeviceIds: Array.from(new Set([...form.targetDeviceIds, ...devicesFromZones])),
      targetZoneIds: form.targetZoneIds,
      slots: {
        free: form.slots.free.map((slot) => ({ index: slot.index, mediaIds: slot.mediaIds })),
        busyMediaIds: form.slots.busyMediaIds,
        rotationSeconds: form.slots.rotationSeconds!,
      },
    };

    if (isEditMode && ruleId) {
      await updateRule({ variables: { id: ruleId, input } });
      snackbar.success(
        intl.formatMessage({ id: 'banners.rule.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createRule({ variables: { input: { ...input, clubId } } });
      snackbar.success(
        intl.formatMessage({ id: 'banners.rule.create.success' }, { name: form.name.trim() })
      );
    }

    navigate('..', { relative: 'path' });
  }, [form, validate, isEditMode, ruleId, clubId, updateRule, createRule, intl, navigate, devices]);

  const onCancel = useCallback(() => {
    navigate('..', { relative: 'path' });
  }, [navigate]);

  const { errors, ...values } = form;

  const getSlotMediaValues = useCallback(
    (slotType: WidgetSlotType, slotIndex: number | null) => {
      const mediaIds =
        slotType === WidgetSlotType.Free && slotIndex !== null
          ? (form.slots.free[slotIndex]?.mediaIds ?? [])
          : form.slots.busyMediaIds;

      const freeSlotMediaMap = new Map(
        rule?.slots?.free?.flatMap((slot) => slot.media?.map((m) => [m.id, m]) ?? []) ?? []
      );
      const busyMediaMap = new Map(rule?.slots?.busy?.map((m) => [m.id, m]) ?? []);

      return mediaIds.map((mediaId) => ({
        mediaId,
        url:
          freeSlotMediaMap.get(mediaId)?.url ||
          busyMediaMap.get(mediaId)?.url ||
          uploadedMediaUrls.get(mediaId),
      }));
    },
    [form.slots, rule?.slots, uploadedMediaUrls]
  );

  return {
    values,
    errors,
    handlers: {
      setField,
      save,
      onCancel,
      setFreeSlotMediaIds,
      setBusySlotMediaIds,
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
      uploadedMediaUrls,
      isUploadingMedia,
      getSlotMediaValues,
    },
  };
}
