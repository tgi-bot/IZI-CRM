import React, { useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Tag } from 'antd';
import { useIntl } from 'react-intl';
import type { SelectProps } from 'antd';
import { LazyLoadSelect, useSelectOptionRender, type SelectOption } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetProductCategoriesDocument,
  GetProductCategoryDocument,
  ProductCategoryFieldsFragmentDoc,
} from '@graphql/generated/graphql';

type ProductCategoriesSelectOptionData = SelectOption & {
  productsCount?: number | null;
};

function ProductCategoriesSelectOption(props: {
  label: string;
  productsCount?: number | null;
  productsCountText: (count: number) => string;
}): React.JSX.Element {
  const productsCount = props.productsCount;

  return (
    <div className="flex items-center justify-between min-w-0">
      <span className="truncate">{props.label}</span>
      {productsCount !== null && productsCount !== undefined && (
        <Tag className="ml-2 shrink-0">{props.productsCountText(productsCount)}</Tag>
      )}
    </div>
  );
}

export interface ProductCategoriesSelectProps extends Omit<
  SelectProps,
  'options' | 'loading' | 'showSearch' | 'onPopupScroll'
> {
  clubId: string;
  isDeleted?: boolean;
  onlyWithProducts?: boolean;
  placeholder?: string;
  additionalOptions?: Array<{ label: string; value: string }>;
}
export function ProductCategoriesSelect({
  clubId,
  isDeleted = false,
  onlyWithProducts = false,
  placeholder,
  value,
  additionalOptions = [],
  ...selectProps
}: ProductCategoriesSelectProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetProductCategoriesDocument,
        variables: {
          filters: {
            clubId,
            isDeleted,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.productCategories?.items ?? [];
      const totalCount = data?.productCategories?.totalCount ?? 0;

      const mapped = items
        .map((item) => getFragmentData(ProductCategoryFieldsFragmentDoc, item))
        .filter((cat) => (!onlyWithProducts ? true : (cat.productsCount ?? 0) > 0))
        .map((cat) => ({
          value: cat.id,
          label: cat.name,
          productsCount: cat.productsCount,
        }));

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, clubId, isDeleted, onlyWithProducts]
  );

  const loadOne = useCallback(
    async (id: string): Promise<ProductCategoriesSelectOptionData | null> => {
      const { data } = await apolloClient.query({
        query: GetProductCategoryDocument,
        variables: { id },
      });

      const cat = data?.productCategory
        ? getFragmentData(ProductCategoryFieldsFragmentDoc, data.productCategory)
        : null;

      if (!cat) return { value: id, label: id };

      return {
        value: cat.id,
        label: cat.name,
        productsCount: cat.productsCount,
      };
    },
    [apolloClient]
  );

  const optionRender = useSelectOptionRender<ProductCategoriesSelectOptionData>(
    (data) => (
      <ProductCategoriesSelectOption
        label={data.label}
        productsCount={data.productsCount}
        productsCountText={(count) => t('productCategories.list.productsCount', { count })}
      />
    ),
    [t]
  );

  const staticOptions = useMemo(() => {
    // Keep additional options and always include "onlyWithProducts" filtering metadata as undefined.
    return additionalOptions.map((opt) => ({
      value: opt.value,
      label: opt.label,
      productsCount: undefined,
    }));
  }, [additionalOptions]);

  return (
    <LazyLoadSelect
      {...selectProps}
      value={value}
      placeholder={placeholder}
      options={staticOptions}
      loadPage={loadPage}
      loadOne={loadOne}
      optionRender={optionRender}
    />
  );
}
