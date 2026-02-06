import React from 'react';
import type { ReactNode } from 'react';
import { useCreateHoldModal } from './hooks/useCreateHoldModal';
import { CreateHoldModalView } from './views/CreateHoldModalView';

export interface CreateHoldWidgetApi {
  open: (deviceId?: string | null) => void;
}

export interface CreateHoldWidgetProps {
  children: (api: CreateHoldWidgetApi) => ReactNode;
}

export function CreateHoldWidget(props: CreateHoldWidgetProps): ReactNode {
  const useCreateHold = useCreateHoldModal();

  return (
    <>
      {props.children({ open: useCreateHold.handlers.open })}

      <CreateHoldModalView
        isOpen={useCreateHold.meta.open}
        isSaving={useCreateHold.meta.loading}
        values={useCreateHold.values}
        errors={useCreateHold.errors}
        handlers={{
          onClose: useCreateHold.handlers.close,
          setField: useCreateHold.handlers.setField,
          onSave: useCreateHold.handlers.save,
        }}
        validate={useCreateHold.validate}
      />
    </>
  );
}
