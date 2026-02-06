import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import { PlayerProductOrderStatus } from '@graphql/generated/graphql';
import { Calendar, Clock, Package, CheckCircle2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedDateTime, FormattedEnum, FormattedPreparationTime } from '@/src/components';

interface OrderInfoSectionProps {
  order: PlayerProductOrderFieldsFragment;
  elapsedTime: number;
}

export const OrderInfoSection: FC<OrderInfoSectionProps> = ({ order, elapsedTime }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const totalQuantity = order.playerProducts?.length || 0;

  const preparationTime =
    order.takenToWorkAt && order.deliveredAt
      ? new Date(order.deliveredAt).getTime() - new Date(order.takenToWorkAt).getTime()
      : null;

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="flex items-center gap-2 text-sm">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground">{t('barOrders.order.created')}</span>
        <span className="font-medium">
          <FormattedDateTime value={order.createdAt} />
        </span>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground">{t('barOrders.order.status')}</span>
        <FormattedEnum enum={PlayerProductOrderStatus} value={order.status} />
      </div>
      {order.status === PlayerProductOrderStatus.Delivered && order.deliveredAt && (
        <div className="flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
          <span className="text-muted-foreground">{t('barOrders.order.delivered')}</span>
          <span className="font-medium">
            <FormattedDateTime value={order.deliveredAt} />
          </span>
        </div>
      )}
      <div className="flex items-center gap-2 text-sm">
        <Clock className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground">{t('barOrders.order.preparationTime')}</span>
        {order.status === PlayerProductOrderStatus.Pending ? (
          <span className="font-medium">
            <FormattedPreparationTime value={elapsedTime} />
          </span>
        ) : preparationTime !== null ? (
          <span className="font-medium">
            <FormattedPreparationTime value={preparationTime} />
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Package className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground">{t('barOrders.order.totalProducts')}</span>
        <span className="font-medium">
          {totalQuantity} {t('barOrders.order.productsCount')}
        </span>
      </div>
    </div>
  );
};
