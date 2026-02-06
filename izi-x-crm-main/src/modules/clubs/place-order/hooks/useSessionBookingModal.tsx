import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import dayjs, { type Dayjs } from 'dayjs';
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { EntityType, useNavStack } from '@/src/core';
import { usePlaceOrder } from '@/src/modules/clubs/place-order/hooks/usePlaceOrder';
import { useRequireShiftOpen } from '@/src/modules/clubs/shifts/hooks/useRequireShiftOpen';
import {
  CreateSessionDocument,
  StartSessionDocument,
  GetOrderDocument,
  GetSessionsForTimelineDocument,
  GetDeviceHoldsDocument,
  GetDeviceDocument,
  type CreateSessionMutation,
  type CreateSessionMutationVariables,
  type StartSessionMutation,
  type StartSessionMutationVariables,
  OrderPaymentStatus,
  SessionFieldsFragmentDoc,
  DeviceHoldFieldsFragmentDoc,
  type SessionFieldsFragment,
  type DeviceHoldFieldsFragment,
} from '@graphql/generated/graphql';
import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import {
  PlayerTariffListItemFragmentDoc,
  DeviceFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrentClubSafe } from '@/src/pages/crm/hooks';
import type { BookingMode } from '../types';
import { buildTimeRange } from '../utils/bookingTimeUtils';
import {
  validateSessionBookingForm,
  type SessionBookingFormValidationErrors,
} from '../utils/validateSessionBookingForm';

const DEFAULT_DURATION_MINUTES = 60;

export function useSessionBookingModal(params: { onBooked?: () => void }) {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const apolloClient = useApolloClient();
  const clubCtx = useCurrentClubSafe();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const [isOpen, setIsOpen] = useState(false);
  const [bookingMode, setBookingMode] = useState<BookingMode>('playNow');
  const [startAt, setStartAt] = useState<Dayjs | null>(dayjs());
  const [clientId, setClientId] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [deviceZoneId, setDeviceZoneId] = useState<string | null>(null);
  const [errors, setErrors] = useState<SessionBookingFormValidationErrors>({});
  const [showPlaceOrder, setShowPlaceOrder] = useState(false);

  // Calculate dateTimeRange for sessions/holds query
  // Use current date to match control center's selectedDate view
  // Same logic as in useControlCenter: selected day + next day (48 hours)
  const dateTimeRange = useMemo(() => {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const from = new Date(today);
    const to = new Date(today);

    to.setDate(to.getDate() + 1);
    to.setHours(23, 59, 59, 999);

    return { from, to };
  }, []);

  // Get sessions and holds for device status
  const shouldFetchStatus = isOpen && !!clubCtx?.clubId;

  const { data: sessionsData } = useQuery(GetSessionsForTimelineDocument, {
    variables: {
      filters: {
        clubId: clubCtx?.clubId ?? '',
        dateTimeRange: {
          from: dateTimeRange.from.toISOString(),
          to: dateTimeRange.to.toISOString(),
        },
      },
      limit: 100,
      offset: 0,
    },
    skip: !shouldFetchStatus,
    fetchPolicy: 'cache-and-network',
  });

  const { data: holdsData } = useQuery(GetDeviceHoldsDocument, {
    variables: {
      filters: {
        clubId: clubCtx?.clubId ?? '',
        dateTimeRange: {
          from: dateTimeRange.from.toISOString(),
          to: dateTimeRange.to.toISOString(),
        },
      },
      limit: 100,
      offset: 0,
    },
    skip: !shouldFetchStatus,
    fetchPolicy: 'cache-and-network',
  });

  const sessions: SessionFieldsFragment[] = useMemo(
    () =>
      sessionsData?.sessions?.items?.map((item) =>
        getFragmentData(SessionFieldsFragmentDoc, item)
      ) ?? [],
    [sessionsData]
  );

  // Update currentTime every second to ensure accurate status calculation
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const holds: DeviceHoldFieldsFragment[] = useMemo(() => {
    return (
      holdsData?.deviceHolds?.items?.map((item) =>
        getFragmentData(DeviceHoldFieldsFragmentDoc, item)
      ) ?? []
    );
  }, [holdsData, isOpen, dateTimeRange, currentTime]);

  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const placeOrder = usePlaceOrder({
    clearCartOnSuccess: false,
    showSuccessToast: false,
    deviceZoneId,
  });

  const [createSessionMutation] = useMutation<
    CreateSessionMutation,
    CreateSessionMutationVariables
  >(CreateSessionDocument, {
    refetchQueries: ['GetSessions', GetSessionsForTimelineDocument],
    awaitRefetchQueries: false,
  });

  const [startSessionMutation] = useMutation<StartSessionMutation, StartSessionMutationVariables>(
    StartSessionDocument,
    {
      refetchQueries: ['GetSessions', GetSessionsForTimelineDocument],
      awaitRefetchQueries: false,
    }
  );

  const lastCreatedOrderIdRef = useRef<string | null>(null);
  const deviceZoneRequestRef = useRef(0);
  const [awaitingPaymentOrderId, setAwaitingPaymentOrderId] = useState<string | null>(null);
  const nav = useNavStack();
  const { requireShiftOpen, isOpeningShift, ShiftOpenConfirmDialog } = useRequireShiftOpen();

  const validate = useCallback(() => {
    const result = validateSessionBookingForm(
      {
        clientId,
        bookingMode,
        deviceId,
        startAt,
      },
      intl
    );

    if (result.ok === false) {
      setErrors(result.errors);
    }

    return result;
  }, [clientId, bookingMode, deviceId, startAt, intl]);

  const tariffItems = useMemo(() => {
    return placeOrder.form.items.filter((i) => i.tariffId);
  }, [placeOrder.form.items]);

  const loadOrder = useCallback(
    async (orderId: string): Promise<OrderFieldsFragment | null> => {
      const { data } = await apolloClient.query({
        query: GetOrderDocument,
        variables: { id: orderId },
        fetchPolicy: 'network-only',
      });

      return (data?.order as OrderFieldsFragment | undefined) ?? null;
    },
    [apolloClient]
  );

  const handleSetDeviceId = useCallback(
    (value: string | null) => {
      setDeviceId(value);
      setDeviceZoneId(null);
      if (value && errors.deviceId) {
        setErrors((prev) => ({ ...prev, deviceId: undefined }));
      }

      if (!value) return;

      const requestId = ++deviceZoneRequestRef.current;

      void apolloClient
        .query({
          query: GetDeviceDocument,
          variables: { id: value },
          fetchPolicy: 'network-only',
        })
        .then(({ data }) => {
          if (deviceZoneRequestRef.current !== requestId) return;

          const device = data?.device
            ? getFragmentData(DeviceFieldsFragmentDoc, data.device)
            : null;

          setDeviceZoneId(device?.zoneId ?? null);
        })
        .catch(() => {
          if (deviceZoneRequestRef.current !== requestId) return;
          setDeviceZoneId(null);
        });
    },
    [errors.deviceId, apolloClient]
  );

  const open = useCallback(() => {
    setIsOpen(true);
    setBookingMode('playNow');
    setStartAt(dayjs());
    setClientId(null);
    setDeviceId(null);
    setDeviceZoneId(null);
    setErrors({});
    setShowPlaceOrder(false);
    lastCreatedOrderIdRef.current = null;
    setAwaitingPaymentOrderId(null);
  }, []);

  const openWithDevice = useCallback(
    (deviceId: string) => {
      setIsOpen(true);
      setBookingMode('playNow');
      setStartAt(dayjs());
      setClientId(null);
      handleSetDeviceId(deviceId);
      setErrors({});
      setShowPlaceOrder(false);
      lastCreatedOrderIdRef.current = null;
      setAwaitingPaymentOrderId(null);
    },
    [handleSetDeviceId]
  );

  const close = useCallback(() => {
    setIsOpen(false);
    setShowPlaceOrder(false);
    lastCreatedOrderIdRef.current = null;
    setAwaitingPaymentOrderId(null);
    placeOrder.handlers.clearCart();
  }, [placeOrder.handlers.clearCart]);

  const handleSetClientId = useCallback(
    (value: string | null) => {
      setClientId(value);
      if (value && errors.clientId) {
        setErrors((prev) => ({ ...prev, clientId: undefined }));
      }
    },
    [errors.clientId]
  );

  const handleSetStartAt = useCallback(
    (value: Dayjs | null) => {
      setStartAt(value);
      if (value && errors.startAt) {
        setErrors((prev) => ({ ...prev, startAt: undefined }));
      }
    },
    [errors.startAt]
  );

  const handleGoToPlaceOrder = useCallback(() => {
    const validationResult = validate();

    if (validationResult.ok) {
      // Set client in order form
      placeOrder.handlers.setClient(clientId || undefined);
      setShowPlaceOrder(true);
    }
  }, [validate, clientId, placeOrder.handlers]);

  const findPlayerTariffId = useCallback(
    (order: OrderFieldsFragment): string | null => {
      const cartTariff = tariffItems[0];

      if (!cartTariff?.tariffId) return null;
      if (!cartTariff.zoneId) return null;

      const multiplier = cartTariff.purchaseMultiplier ?? 1;

      const candidates =
        order.playerTariffs
          ?.map((pt) => getFragmentData(PlayerTariffListItemFragmentDoc, pt))
          .filter((pt) => !pt.playerComboId)
          .filter((pt) => pt.tariffId === cartTariff.tariffId)
          .filter((pt) => (pt.zone?.id ?? null) === cartTariff.zoneId)
          .filter((pt) => (pt.purchaseMultiplier ?? 1) === multiplier) ?? [];

      return candidates[0]?.id ?? null;
    },
    [tariffItems]
  );

  const finalizeBookingAfterPaidOrder = useCallback(
    async (order: OrderFieldsFragment) => {
      const playerTariffId = findPlayerTariffId(order);

      if (!playerTariffId) {
        snackbar.error(t('placeOrder.booking.errors.playerTariffNotFound'));

        return;
      }

      const timeRange = buildTimeRange({
        mode: bookingMode,
        startAt: bookingMode === 'chooseTime' ? startAt : null,
        durationMinutes: DEFAULT_DURATION_MINUTES,
      });

      const createRes = await createSessionMutation({
        variables: {
          input: {
            playerTariffId,
            deviceId: deviceId ?? undefined,
            plannedStartAt: timeRange.from,
            plannedEndAt: timeRange.to,
          },
        },
      });

      const session = createRes.data?.createSession.session;

      if (!session) {
        snackbar.error(t('placeOrder.booking.errors.createSessionFailed'));

        return;
      }

      const sessionData = getFragmentData(SessionFieldsFragmentDoc, session);
      const sessionId = sessionData.id;

      if (!sessionId) {
        snackbar.error(t('placeOrder.booking.errors.createSessionFailed'));

        return;
      }

      await startSessionMutation({
        variables: {
          input: { sessionId },
        },
      });

      snackbar.success(t('placeOrder.booking.success'));
      params.onBooked?.();

      placeOrder.handlers.clearCart();
      lastCreatedOrderIdRef.current = null;
      setAwaitingPaymentOrderId(null);
      setIsOpen(false);
    },
    [
      bookingMode,
      startAt,
      deviceId,
      createSessionMutation,
      startSessionMutation,
      findPlayerTariffId,
      params.onBooked,
      placeOrder.handlers.clearCart,
      t,
    ]
  );

  // Custom submit handler: create order, navigate to it for payment
  const handleSubmit = useCallback(async () => {
    const order = await placeOrder.handlers.submit();

    if (!order?.id) return;

    // Navigate to order for payment
    nav.push(EntityType.ORDER, { id: order.id });
    setAwaitingPaymentOrderId(order.id);
    lastCreatedOrderIdRef.current = order.id;
    setIsOpen(false);
  }, [placeOrder.handlers, nav]);

  // When order is opened via nav-stack, it handles the payment UI itself.
  // We just watch that order until it becomes paid, then finalize booking.
  useEffect(() => {
    if (!awaitingPaymentOrderId) return;

    const current = nav.currentEntity;
    const currentOrderId =
      current?.type === EntityType.ORDER && current.id && 'orderId' in current.id
        ? ((current.id as { orderId?: string }).orderId ?? null)
        : null;

    // If user closed the order overlay without paying, bring the booking modal back.
    if (currentOrderId !== awaitingPaymentOrderId) {
      setIsOpen(true);
      setShowPlaceOrder(true);
      setAwaitingPaymentOrderId(null);
      lastCreatedOrderIdRef.current = null;

      return;
    }

    let cancelled = false;
    const interval = window.setInterval(() => {
      if (cancelled) return;
      void loadOrder(awaitingPaymentOrderId)
        .then((order) => {
          if (!order || cancelled) return;
          if (order.paymentStatus !== OrderPaymentStatus.Paid) return;
          void finalizeBookingAfterPaidOrder(order);
        })
        .catch(() => {
          // ignore transient polling errors
        });
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [awaitingPaymentOrderId, finalizeBookingAfterPaidOrder, loadOrder, nav.currentEntity]);

  return {
    values: {
      clientId,
      bookingMode,
      startAt,
      deviceId,
    },
    errors,
    options: {
      deviceZoneId,
      sessions,
      holds,
      currentTime,
    },
    validate,
    meta: {
      isOpen,
      showPlaceOrder,
    },
    handlers: {
      open,
      openWithDevice,
      close,
      setBookingMode,
      setStartAt: handleSetStartAt,
      setClientId: handleSetClientId,
      setDeviceId: handleSetDeviceId,
      onGoToPlaceOrder: handleGoToPlaceOrder,
    },
    placeOrder: {
      form: placeOrder.form,
      loading: placeOrder.loading,
      canSubmit: placeOrder.canSubmit,
      needsTariffConfiguration: placeOrder.needsTariffConfiguration,
      handlers: {
        ...placeOrder.handlers,
        submit: handleSubmit,
      },
    },
    renderPaymentModal: null,
    ShiftOpenConfirmDialog,
  };
}
