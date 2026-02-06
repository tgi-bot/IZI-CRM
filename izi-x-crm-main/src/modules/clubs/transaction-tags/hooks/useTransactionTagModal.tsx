import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateTransactionTagDocument,
  UpdateTransactionTagDocument,
  type CreateTransactionTagMutation,
  type CreateTransactionTagMutationVariables,
  type TransactionTagFieldsFragment,
  type UpdateTransactionTagMutation,
  type UpdateTransactionTagMutationVariables,
  type TransactionType,
  type ChargeSubject,
  type AccountType,
  type TransactionDirection,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import {
  validateTransactionTagForm,
  type TransactionTagFormValidationErrors,
} from '../utils/validateTransactionTagForm';
import { getTransactionFieldsForTypeInTag } from '@/src/components';

type Mode = 'create' | 'edit' | 'view';
export type TransactionTagFormState = {
  title: string;
  applicableTypes: TransactionType | null;
  applicableSubjects: ChargeSubject[];
  applicableAccountTypes: AccountType[];
  applicableDirections: TransactionDirection[];
  errors: TransactionTagFormValidationErrors;
};

const INITIAL_FORM_STATE: TransactionTagFormState = {
  title: '',
  applicableTypes: null,
  applicableSubjects: [],
  applicableAccountTypes: [],
  applicableDirections: [],
  errors: {},
};

export function useTransactionTagModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();
  const [tag, setTag] = useState<TransactionTagFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<TransactionTagFormState>(INITIAL_FORM_STATE);
  const [createTag, createState] = useMutation<
    CreateTransactionTagMutation,
    CreateTransactionTagMutationVariables
  >(CreateTransactionTagDocument, {
    refetchQueries: ['GetTransactionTags'],
    awaitRefetchQueries: true,
  });
  const [updateTag, updateState] = useMutation<
    UpdateTransactionTagMutation,
    UpdateTransactionTagMutationVariables
  >(UpdateTransactionTagDocument, {
    refetchQueries: ['GetTransactionTags'],
    awaitRefetchQueries: true,
  });
  const mode: Mode = tag === undefined || tag === null ? 'create' : 'edit';
  const readOnly = false;
  const isOpen = tag !== undefined;
  const open = (nextTag: TransactionTagFieldsFragment | null) => {
    setTag(nextTag);
    setForm(
      nextTag
        ? {
            title: nextTag.title ?? '',
            applicableTypes: nextTag.applicableTypes?.[0] ?? null,
            applicableSubjects: nextTag.applicableSubjects ?? [],
            applicableAccountTypes: nextTag.applicableAccountTypes ?? [],
            applicableDirections: nextTag.applicableDirections ?? [],
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setTag(undefined);
  };

  const setField =
    <K extends keyof TransactionTagFormState>(key: K) =>
    (value: TransactionTagFormState[K]) =>
      setForm((prev) => {
        const nextForm = {
          ...prev,
          [key]: value,
          errors:
            key !== 'errors' && key in prev.errors
              ? { ...prev.errors, [key]: undefined }
              : prev.errors,
        };

        if (key === 'applicableTypes') {
          const newType = value as TransactionType | null;
          const visibleFields = getTransactionFieldsForTypeInTag(newType);

          if (!visibleFields.includes('subject')) {
            nextForm.applicableSubjects = [];
          }

          if (!visibleFields.includes('accountType')) {
            nextForm.applicableAccountTypes = [];
          }

          if (!visibleFields.includes('direction')) {
            nextForm.applicableDirections = [];
          }
        }

        return nextForm;
      });
  const validate = useCallback(() => {
    const result = validateTransactionTagForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async () => {
    const input = {
      title: form.title.trim(),
      applicableTypes: form.applicableTypes ? [form.applicableTypes] : [],
      applicableSubjects: form.applicableSubjects,
      applicableAccountTypes: form.applicableAccountTypes,
      applicableDirections: form.applicableDirections,
    };

    if (tag) {
      await updateTag({
        variables: {
          id: tag.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'transactionTags.tag.update.success' },
          { name: form.title.trim() }
        )
      );
    } else {
      await createTag({
        variables: {
          input: {
            ...input,
            organizationId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'transactionTags.tag.create.success' },
          { name: form.title.trim() }
        )
      );
    }

    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      mode,
      readOnly,
      loading: createState.loading || updateState.loading,
    },
  };
}
