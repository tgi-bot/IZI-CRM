import React, { useEffect, useMemo, useState } from 'react';
import type { FC, RefObject } from 'react';
import { Package, X } from 'lucide-react';
import { Input } from 'antd';
import { useIntl } from 'react-intl';
import { ToggleButton, EmptyState, AppLoading, Button } from '@/src/components';
import { Pagination } from 'antd';
import { CatalogItemCardView } from './CatalogItemCardView';
import { useCatalogItems } from '../hooks/useCatalogItems';
import { ProductCategoriesSelect } from '@/src/components';
import { TariffGroupsSelect } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import type { MessageKey } from '@/src/generated/messages';
import { CatalogItemType } from '../types';

interface ProductCatalogViewProps {
  onProductAdd: (itemId: string, itemType: CatalogItemType) => Promise<void>;
  dialogContentRef: RefObject<HTMLDivElement>;
  cartItems: Array<{
    productId?: string;
    comboId?: string;
    tariffId?: string;
    quantity: number;
  }>;
  deviceZoneId?: string | null;
}

export const ProductCatalogView: FC<ProductCatalogViewProps> = ({
  onProductAdd,
  dialogContentRef: _dialogContentRef,
  cartItems,
  deviceZoneId,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { clubId } = useCurrentClub();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemType, setSelectedItemType] = useState<CatalogItemType>(CatalogItemType.Tariff);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [_loadingItems, setLoadingItems] = useState<Set<string>>(new Set());

  const { products, tariffs, combos } = useCatalogItems({
    clubId,
    productsSearch: selectedItemType === CatalogItemType.Product ? searchQuery : '',
    productsCategoryIds: selectedItemType === CatalogItemType.Product ? selectedCategoryIds : [],
    tariffsSearch: selectedItemType === CatalogItemType.Tariff ? searchQuery : '',
    tariffsGroupIds: selectedItemType === CatalogItemType.Tariff ? selectedCategoryIds : [],
    combosSearch: selectedItemType === CatalogItemType.Combo ? searchQuery : '',
    deviceZoneId,
  });

  const currentCatalog = useMemo(() => {
    if (selectedItemType === CatalogItemType.Product) return products;
    if (selectedItemType === CatalogItemType.Tariff) return tariffs;

    return combos;
  }, [selectedItemType, products, tariffs, combos]);

  const filteredItems = useMemo(() => {
    return currentCatalog.items.sort((a, b) => a.order - b.order);
  }, [currentCatalog.items]);

  // Calculate quantity for each item in cart
  const itemQuantities = useMemo(() => {
    const quantities = new Map<string, number>();

    cartItems.forEach((cartItem) => {
      if (cartItem.productId) {
        const key = `${CatalogItemType.Product}-${cartItem.productId}`;

        quantities.set(key, (quantities.get(key) || 0) + cartItem.quantity);
      } else if (cartItem.comboId) {
        const key = `${CatalogItemType.Combo}-${cartItem.comboId}`;

        quantities.set(key, (quantities.get(key) || 0) + cartItem.quantity);
      } else if (cartItem.tariffId) {
        const key = `${CatalogItemType.Tariff}-${cartItem.tariffId}`;

        quantities.set(key, (quantities.get(key) || 0) + cartItem.quantity);
      }
    });

    return quantities;
  }, [cartItems]);

  useEffect(() => {
    if (selectedItemType === CatalogItemType.Product) {
      products.onPageChange(1);
    } else if (selectedItemType === CatalogItemType.Tariff) {
      tariffs.onPageChange(1);
    } else {
      combos.onPageChange(1);
    }
  }, [selectedItemType, products.onPageChange, tariffs.onPageChange, combos.onPageChange]);

  const handleItemTypeChange = (type: CatalogItemType) => {
    setSelectedItemType(type);
    setSelectedCategoryIds([]);
    setSearchQuery('');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategoryIds([]);
  };

  const searchPlaceholder = useMemo(() => {
    if (selectedItemType === CatalogItemType.Product) {
      return t('placeOrder.catalog.searchPlaceholder.products');
    } else if (selectedItemType === CatalogItemType.Tariff) {
      return t('placeOrder.catalog.searchPlaceholder.tariffs');
    } else {
      return t('placeOrder.catalog.searchPlaceholder.combos');
    }
  }, [selectedItemType, t]);

  const handleProductAdd = async (itemId: string, itemType: CatalogItemType) => {
    const itemKey = `${itemType}-${itemId}`;

    setLoadingItems((prev) => new Set(prev).add(itemKey));
    try {
      await onProductAdd(itemId, itemType);
    } finally {
      setLoadingItems((prev) => {
        const next = new Set(prev);

        next.delete(itemKey);

        return next;
      });
    }
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategoryIds.length > 0;

  const emptyTitle = useMemo(() => {
    if (hasActiveFilters) {
      if (selectedItemType === CatalogItemType.Product) {
        return t('placeOrder.catalog.empty.titleWithFiltersProducts');
      } else if (selectedItemType === CatalogItemType.Tariff) {
        return t('placeOrder.catalog.empty.titleWithFiltersTariffs');
      } else {
        return t('placeOrder.catalog.empty.titleWithFiltersCombos');
      }
    } else {
      if (selectedItemType === CatalogItemType.Product) {
        return t('placeOrder.catalog.empty.titleProducts');
      } else if (selectedItemType === CatalogItemType.Tariff) {
        return t('placeOrder.catalog.empty.titleTariffs');
      } else {
        return t('placeOrder.catalog.empty.titleCombos');
      }
    }
  }, [hasActiveFilters, selectedItemType, t]);

  return (
    <div className="flex flex-col h-full">
      <div className="space-y-2 pb-3 border-b flex-shrink-0">
        <Input.Search
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onSearch={(value) => setSearchQuery(value)}
          placeholder={searchPlaceholder}
          allowClear
          style={{ width: '100%' }}
        />

        <div className="flex gap-1.5 items-center flex-wrap">
          <ToggleButton
            pressed={selectedItemType === CatalogItemType.Tariff}
            onPressedChange={() => handleItemTypeChange(CatalogItemType.Tariff)}
          >
            {t('placeOrder.catalog.itemTypes.tariffs')}
          </ToggleButton>
          <ToggleButton
            pressed={selectedItemType === CatalogItemType.Product}
            onPressedChange={() => handleItemTypeChange(CatalogItemType.Product)}
          >
            {t('placeOrder.catalog.itemTypes.products')}
          </ToggleButton>
          <ToggleButton
            pressed={selectedItemType === CatalogItemType.Combo}
            onPressedChange={() => handleItemTypeChange(CatalogItemType.Combo)}
          >
            {t('placeOrder.catalog.itemTypes.combos')}
          </ToggleButton>

          {selectedItemType === CatalogItemType.Product && (
            <ProductCategoriesSelect
              mode="multiple"
              clubId={clubId}
              isDeleted={false}
              onlyWithProducts={true}
              value={selectedCategoryIds}
              onChange={(value) => {
                const ids = Array.isArray(value) ? value.map(String) : value ? [String(value)] : [];

                setSelectedCategoryIds(ids);
              }}
              placeholder={t('placeOrder.catalog.categoryPlaceholder.products')}
              maxTagCount="responsive"
              style={{ width: '200px', minWidth: '200px' }}
            />
          )}

          {selectedItemType === CatalogItemType.Tariff && (
            <TariffGroupsSelect
              mode="multiple"
              clubId={clubId}
              isDeleted={false}
              value={selectedCategoryIds}
              onChange={(value) => {
                const ids = Array.isArray(value) ? value.map(String) : value ? [String(value)] : [];

                setSelectedCategoryIds(ids);
              }}
              placeholder={t('placeOrder.catalog.categoryPlaceholder.tariffs')}
              maxTagCount="responsive"
              style={{ width: '200px', minWidth: '200px' }}
            />
          )}

          {hasActiveFilters && (
            <Button
              variant="outline"
              size="icon"
              onClick={clearFilters}
              title={t('placeOrder.catalog.resetFilters')}
              className="h-10 w-10 border-dashed shrink-0"
            >
              <X size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pt-3 flex flex-col min-h-0">
        {currentCatalog.loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
              <AppLoading fullscreen={false} />
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={Package}
            title={emptyTitle}
            description={
              hasActiveFilters
                ? t('placeOrder.catalog.empty.descriptionWithFilters')
                : t('placeOrder.catalog.empty.description')
            }
          />
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                {filteredItems.map((item) => {
                  const itemKey = `${item.type}-${item.id}`;
                  const quantity = itemQuantities.get(itemKey) || 0;

                  return (
                    <CatalogItemCardView
                      key={itemKey}
                      item={item}
                      quantity={quantity}
                      onAdd={() => {
                        void handleProductAdd(item.id, item.type);
                      }}
                    />
                  );
                })}
              </div>
            </div>
            {currentCatalog.pagination.total > currentCatalog.pagination.limit && (
              <div className="flex-shrink-0 pt-4 border-t">
                <Pagination
                  current={currentCatalog.pagination.page}
                  pageSize={currentCatalog.pagination.limit}
                  total={currentCatalog.pagination.total}
                  onChange={currentCatalog.onPageChange}
                  onShowSizeChange={(_, size) => currentCatalog.onPageSizeChange(size)}
                  showSizeChanger
                  pageSizeOptions={[20, 50, 100]}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
