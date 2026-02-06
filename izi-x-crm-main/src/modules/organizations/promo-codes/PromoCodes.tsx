import React from 'react';
import type { FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, Plus } from 'lucide-react';
import { Button } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { PromoCodesTable } from './components/PromoCodesTable';
import { PromoCodeModalView } from './components/PromoCodeModalView';
import { usePromoCodes } from './hooks/usePromoCodes';
import { useIntl } from 'react-intl';
import type { PromoCode } from './types';

/**
 * PromoCodes module
 * Displays and manages promo codes for organizations.
 */
export const PromoCodes: FC = () => {
  const {
    promoCodes,
    inventoryView,
    setInventoryView,
    hasArchived,
    toggleArchivePromoCode,
    isPromoCodeModalOpen,
    setIsPromoCodeModalOpen,
    promoCodeForm,
    setPromoCodeForm,
    promoCodeErrors,
    openPromoCodeModal,
    savePromoCode,
    isSavingPromoCode,
    promoCodeSaveError,
    setPromoCodeSaveError,
  } = usePromoCodes();

  const intl = useIntl();
  const navigate = useNavigate();

  const handleAdd = () => {
    openPromoCodeModal();
  };

  const handleRowClick = (promoCode: PromoCode) => {
    // Переходим на вкладку активаций с фильтром по промокоду
    navigate(`../promo-code-activations?promoCodeId=${promoCode.id}`, { relative: 'route' });
  };

  const actions = (
    <>
      {hasArchived && (
        <Button
          variant="amber"
          size="icon"
          active={inventoryView === 'archive'}
          onClick={() => setInventoryView(inventoryView === 'active' ? 'archive' : 'active')}
          title={
            inventoryView === 'archive'
              ? intl.formatMessage({ id: 'pageHeader.showActive' })
              : intl.formatMessage({ id: 'pageHeader.showArchive' })
          }
        >
          <Archive size={18} />
        </Button>
      )}
      <Button onClick={handleAdd} variant="default" size="sm">
        <Plus size={16} className="mr-2" />
        Добавить
      </Button>
    </>
  );

  return (
    <PageContent actions={actions}>
      <PromoCodesTable
        promoCodes={promoCodes}
        inventoryView={inventoryView}
        onToggleArchive={toggleArchivePromoCode}
        onEdit={openPromoCodeModal}
        onRowClick={handleRowClick}
      />

      <PromoCodeModalView
        isOpen={isPromoCodeModalOpen}
        onClose={() => {
          setIsPromoCodeModalOpen(false);
          setPromoCodeSaveError(null);
        }}
        onSave={savePromoCode}
        promoCode={promoCodeForm}
        setPromoCode={setPromoCodeForm}
        errors={promoCodeErrors}
        isLoading={isSavingPromoCode}
        error={promoCodeSaveError}
        onErrorClose={() => setPromoCodeSaveError(null)}
      />
    </PageContent>
  );
};
