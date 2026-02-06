import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useSuspenseQuery, skipToken } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import { useIntl } from 'react-intl';
import {
  CreateClubDocument,
  GetClubDocument,
  UpdateClubDocument,
  ClubBasicFieldsFragmentDoc,
  ClubMediaFieldsFragmentDoc,
  type GetClubQuery,
  SupportedCurrency,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useBasicFieldsForm } from './useBasicFieldsForm';
import { useMediaFieldsForm } from './useMediaFieldsForm';
import { ClubUpsertStep } from '../types';

export function useClubForm(params: { organizationId: string; clubId?: string }) {
  const snackbar = useSnackbar();
  const navigate = useNavigate();
  const intl = useIntl();
  const isEditMode = !!params.clubId;
  const { data: clubQueryData } = useSuspenseQuery<GetClubQuery>(
    GetClubDocument,
    params.clubId
      ? {
          variables: {
            id: params.clubId,
          },
        }
      : skipToken
  );
  const club = isEditMode ? (clubQueryData?.club ?? null) : null;
  const clubBasic = club ? getFragmentData(ClubBasicFieldsFragmentDoc, club) : null;
  const clubMedia = club ? getFragmentData(ClubMediaFieldsFragmentDoc, club) : null;
  const readOnly = isEditMode ? !(clubBasic?.canEdit ?? false) : false;
  const [currentStep, setCurrentStep] = useState<ClubUpsertStep>(ClubUpsertStep.DATA);
  const [createClubMutation, { loading: createLoading }] = useMutation(CreateClubDocument, {
    refetchQueries: ['GetCrmClubs', 'GetOrganizations'],
    awaitRefetchQueries: true,
  });
  const [updateClubMutation, { loading: updateLoading }] = useMutation(UpdateClubDocument, {
    refetchQueries: ['GetCrmClubs', 'GetOrganizations'],
    awaitRefetchQueries: true,
  });
  const loading = createLoading || updateLoading;
  const basicFieldsForm = useBasicFieldsForm({
    clubBasic: clubBasic,
  });
  const mediaFieldsForm = useMediaFieldsForm({
    clubMedia: clubMedia,
  });
  const onCancel = () => {
    navigate('..', { relative: 'path' });
  };

  const onBack = () => {
    if (currentStep === ClubUpsertStep.MEDIA) setCurrentStep(ClubUpsertStep.DATA);
  };

  const onNext = useCallback(() => {
    const result = basicFieldsForm.validate();

    if (result.ok) {
      setCurrentStep(ClubUpsertStep.MEDIA);
    }
  }, [basicFieldsForm]);
  const handleSave = useCallback(async () => {
    const input = {
      name: basicFieldsForm.values.name,
      contactPhone: basicFieldsForm.values.contactPhone,
      countryCode: basicFieldsForm.values.countryCode,
      city: basicFieldsForm.values.city,
      address: basicFieldsForm.values.address,
      addressHint: basicFieldsForm.values.addressHint,
      schedule: basicFieldsForm.values.schedule || null,
      description: basicFieldsForm.values.description || null,
      currency: basicFieldsForm.values.currency as SupportedCurrency,
      timezone: basicFieldsForm.values.timezone,
      coordinates: basicFieldsForm.values.coordinates,
      features: basicFieldsForm.values.features,
      logoMediaId: mediaFieldsForm.values.logo.mediaId ?? null,
      coverMediaId: mediaFieldsForm.values.cover.mediaId ?? null,
      mediaIds: mediaFieldsForm.values.interior.map((m) => m.mediaId).filter(Boolean),
    };

    if (params.clubId) {
      await updateClubMutation({ variables: { id: params.clubId, input } });
    } else {
      await createClubMutation({
        variables: { input: { ...input, organizationId: params.organizationId } },
      });
    }

    const name = basicFieldsForm.values.name || intl.formatMessage({ id: 'clubs.form.name' });

    snackbar.success(
      intl.formatMessage(
        { id: params.clubId ? 'clubs.notifications.updated' : 'clubs.notifications.created' },
        { name }
      )
    );
    navigate('..', { relative: 'path' });
  }, [
    basicFieldsForm,
    mediaFieldsForm,
    params,
    intl,
    navigate,
    updateClubMutation,
    createClubMutation,
  ]);
  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (currentStep === ClubUpsertStep.DATA) {
        onNext();

        return;
      }
    },
    [currentStep, onNext]
  );
  const onSaveClick = useCallback(async () => {
    await handleSave();
  }, [handleSave]);

  return {
    mode: isEditMode ? 'edit' : 'create',
    currentStep,
    loading,
    readOnly,
    onCancel,
    onBack,
    dataForm: basicFieldsForm,
    mediaForm: mediaFieldsForm,
    onNext,
    onSubmit,
    onSaveClick,
  };
}
