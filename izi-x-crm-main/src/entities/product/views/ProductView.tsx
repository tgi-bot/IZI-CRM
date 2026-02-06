import React, { useMemo } from 'react';
import type { FC } from 'react';
import { Tag } from 'antd';
import ReactMarkdown from 'react-markdown';
import { EntitySection, EntityField, EntityInfoCard, EntityMetadata } from '@/src/components';
import { Package, Coins, Box, AlertCircle, Archive } from 'lucide-react';
import type { ProductFieldsFragment } from '@graphql/generated/graphql';
import { PurchaseChannel } from '@graphql/generated/graphql';
import { Media } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDate, FormattedEnum } from '@/src/components';
import { formatStatusBadgeStyle } from '@/src/components';

interface ProductViewProps {
  product: ProductFieldsFragment;
}

export const ProductView: FC<ProductViewProps> = ({ product }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const isArchived = product.deletedAt !== null && product.deletedAt !== undefined;
  const isLowStock =
    product.minStock !== null &&
    product.minStock !== undefined &&
    product.stock <= product.minStock;
  const uniqueChannels = useMemo(
    () => Array.from(new Set(product.purchaseChannels)),
    [product.purchaseChannels]
  );

  return (
    <div className="space-y-6">
      {/* Изображение и основная информация */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-4">
          <EntityField
            label={t('products.view.name')}
            value={<span className="font-medium">{product.name}</span>}
          />
          <EntityField
            label={t('products.view.price')}
            icon={Coins}
            value={<span className="font-medium">{formatAmount(product.price)}</span>}
          />
          <EntityField
            label={t('products.view.category')}
            icon={Package}
            value={<span>{product.category?.name || product.categoryId || '—'}</span>}
          />
          <EntityField
            label={t('products.view.status')}
            icon={Archive}
            value={
              <Tag
                variant="outlined"
                style={
                  isArchived ? formatStatusBadgeStyle('neutral') : formatStatusBadgeStyle('success')
                }
              >
                {isArchived ? t('products.view.archived') : t('products.view.active')}
              </Tag>
            }
          />
        </div>
        {product.image?.url && (
          <div className="flex items-start justify-end">
            <Media
              src={product.image.url}
              alt={product.name}
              className="w-40 h-40 object-cover rounded-lg border"
            />
          </div>
        )}
      </div>

      {/* Описания */}
      {(product.description || product.technicalDescription) && (
        <EntitySection>
          <div className="space-y-4">
            {product.description && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">
                  {t('products.view.marketingDescription')}
                </p>
                <div className="text-sm text-foreground markdown-content">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      h1: ({ children }) => (
                        <h1 className="text-lg font-bold mb-2 mt-4 first:mt-0">{children}</h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-base font-bold mb-2 mt-4 first:mt-0">{children}</h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-sm font-bold mb-2 mt-3 first:mt-0">{children}</h3>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
                      ),
                      li: ({ children }) => <li className="ml-2">{children}</li>,
                      a: ({ href, children }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline hover:text-primary/80"
                        >
                          {children}
                        </a>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-semibold">{children}</strong>
                      ),
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children, className }) => {
                        const isInline = !className;

                        return isInline ? (
                          <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">
                            {children}
                          </code>
                        ) : (
                          <code className="block bg-muted p-2 rounded text-xs font-mono overflow-x-auto mb-2">
                            {children}
                          </code>
                        );
                      },
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-border pl-4 italic my-2">
                          {children}
                        </blockquote>
                      ),
                    }}
                  >
                    {product.description}
                  </ReactMarkdown>
                </div>
              </div>
            )}
            {product.technicalDescription && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">
                  {t('products.view.technicalDescription')}
                </p>
                <div className="text-sm text-foreground markdown-content">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      h1: ({ children }) => (
                        <h1 className="text-lg font-bold mb-2 mt-4 first:mt-0">{children}</h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-base font-bold mb-2 mt-4 first:mt-0">{children}</h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-sm font-bold mb-2 mt-3 first:mt-0">{children}</h3>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
                      ),
                      li: ({ children }) => <li className="ml-2">{children}</li>,
                      a: ({ href, children }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline hover:text-primary/80"
                        >
                          {children}
                        </a>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-semibold">{children}</strong>
                      ),
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children, className }) => {
                        const isInline = !className;

                        return isInline ? (
                          <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">
                            {children}
                          </code>
                        ) : (
                          <code className="block bg-muted p-2 rounded text-xs font-mono overflow-x-auto mb-2">
                            {children}
                          </code>
                        );
                      },
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-border pl-4 italic my-2">
                          {children}
                        </blockquote>
                      ),
                    }}
                  >
                    {product.technicalDescription}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </EntitySection>
      )}

      {/* Склад */}
      <EntitySection title={t('products.view.warehouse')}>
        <div
          className={
            product.minStock !== null && product.minStock !== undefined
              ? 'grid grid-cols-2 gap-4'
              : 'grid grid-cols-1 gap-4'
          }
        >
          <EntityInfoCard
            icon={Box}
            label={t('products.view.stock')}
            value={product.stock}
            warning={isLowStock}
          />
          {product.minStock !== null && product.minStock !== undefined && (
            <EntityInfoCard
              icon={AlertCircle}
              label={t('products.view.minStock')}
              value={product.minStock}
            />
          )}
        </div>
      </EntitySection>

      {/* Отображение */}
      {uniqueChannels.length > 0 && (
        <EntitySection title={t('products.view.display')}>
          <div className="flex flex-wrap gap-1.5">
            {uniqueChannels.map((channel) => (
              <Tag key={channel} variant="outlined">
                <FormattedEnum enum={PurchaseChannel} value={channel} />
              </Tag>
            ))}
          </div>
        </EntitySection>
      )}

      {/* Дополнительная информация */}
      <EntityMetadata
        items={[
          { label: t('products.view.productId'), value: product.id },
          ...(product.createdAt
            ? [
                {
                  label: t('products.view.created'),
                  value: (
                    <FormattedDate value={new Date(product.createdAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
          ...(product.updatedAt
            ? [
                {
                  label: t('products.view.updated'),
                  value: (
                    <FormattedDate value={new Date(product.updatedAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
