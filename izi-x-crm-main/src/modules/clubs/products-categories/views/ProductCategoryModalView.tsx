import * as React from 'react';
import type { ReactNode } from 'react';
import { Input } from 'antd';
import { useIntl } from 'react-intl';
import { Folder } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/src/components';
import type { ProductCategoryFormState } from '../hooks/useProductCategoryModal';
import type { ProductCategoryFormValidationErrors } from '../utils/validateProductCategoryForm';

export interface ProductCategoryModalViewProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  isSaving: boolean;
  values: Omit<ProductCategoryFormState, 'errors'>;
  errors: ProductCategoryFormValidationErrors;
  handlers: {
    onClose: () => void;
    setField: <K extends keyof ProductCategoryFormState>(
      key: K
    ) => (value: ProductCategoryFormState[K]) => void;
    onSave: () => void | Promise<void>;
  };
  validate: () => { ok: true } | { ok: false; errors: ProductCategoryFormValidationErrors };
}
export function ProductCategoryModalView(props: ProductCategoryModalViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleSave = () => {
    const result = props.validate();

    if (!result.ok) {
      return;
    }

    void props.handlers.onSave();
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.handlers.onClose}>
      <DialogContent className="sm:max-w-[700px] p-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-brand/10 text-brand rounded-2xl flex items-center justify-center shadow-inner">
              <Folder size={24} />
            </div>
            <div>
              <DialogTitle>
                {props.mode === 'create'
                  ? t('productCategories.modal.createTitle')
                  : t('productCategories.modal.editTitle')}
              </DialogTitle>
              <DialogDescription>
                {props.mode === 'create'
                  ? t('productCategories.modal.createDescription')
                  : t('productCategories.modal.editDescription')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="px-6 pb-4">
            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>
                    {t('productCategories.modal.fields.name')}{' '}
                    <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    value={props.values.name}
                    onChange={(e) => props.handlers.setField('name')(e.target.value)}
                    placeholder={t('productCategories.modal.fields.namePlaceholder')}
                    status={props.errors.name ? 'error' : undefined}
                  />
                  {props.errors.name && <FieldError>{props.errors.name}</FieldError>}
                </Field>
              </FieldGroup>
            </FieldSet>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button type="button" variant="outline" onClick={props.handlers.onClose}>
              {t('actions.cancel')}
            </Button>

            <Button type="button" variant="brand" onClick={handleSave} disabled={props.isSaving}>
              {props.isSaving ? t('common.loading') : t('productCategories.modal.actions.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
