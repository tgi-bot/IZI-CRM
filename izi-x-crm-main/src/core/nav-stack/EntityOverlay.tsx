import React, { Suspense, createElement, useEffect, useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/src/components';
import { EntityErrorBoundary } from './EntityErrorBoundary';
import { EntityLoading } from '@/src/components';
import { useNavStack } from './NavStackContext';
import { entityRegistry } from '@/src/entities/registry';
import { EntityType } from '@/src/entities/types';
import type { MessageKey } from '@/src/generated/messages';
import { usePermissions } from '@/src/pages/crm/hooks';
import { hasAccess } from '@/src/core/access';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useCurrentUserProfile } from '@/src/core/auth';

/**
 * Entity Overlay Component
 * Renders Dialog wrapper with entity component inside
 * Handles ESC, overlay click, and close button
 * - ESC / close button = pop (remove last entity)
 * - Overlay click = closeAll (clear entire stack)
 * Uses Suspense for loading states and ErrorBoundary for error handling
 */
export const EntityOverlay: FC = () => {
  const { currentEntity, pop, closeAll } = useNavStack();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { permissions } = usePermissions();
  const user = useCurrentUserProfile();
  const org = useCurrentOrganization();
  const isOrgOwner = Boolean(
    user.id && org.organization.ownerId && user.id === org.organization.ownerId
  );

  const entry = currentEntity ? entityRegistry[currentEntity.type] : null;
  const allowed = useMemo(() => {
    if (!permissions || !entry) return true;
    if (!entry.access) return true;

    return hasAccess(permissions, entry.access, { mode: 'all', isOrgOwner });
  }, [entry?.access, permissions, isOrgOwner]);

  useEffect(() => {
    if (!permissions || !currentEntity) return;
    if (!allowed) {
      pop();
    }
  }, [allowed, permissions, pop, currentEntity?.type, currentEntity?.id]);

  if (!currentEntity) {
    return null;
  }

  if (permissions && !allowed) {
    return null;
  }

  const isOrder = currentEntity.type === EntityType.ORDER;
  const maxWidthClass = isOrder ? 'sm:max-w-[900px]' : 'sm:max-w-[700px]';

  const entityTitle = t(entry.titleKey);

  return (
    <Dialog open={true} onOpenChange={(open) => !open && pop()}>
      <DialogContent
        className={`${maxWidthClass} max-h-[90vh] overflow-y-auto`}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
          pop();
        }}
        onPointerDownOutside={(e) => {
          e.preventDefault();
          closeAll();
        }}
      >
        <DialogHeader showCloseButton={true}>
          <DialogTitle>{entityTitle}</DialogTitle>
        </DialogHeader>

        <div className="mt-1 pb-2">
          <EntityErrorBoundary key={`${currentEntity.type}-${JSON.stringify(currentEntity.id)}`}>
            <Suspense fallback={<EntityLoading />}>{createElement(entry.component)}</Suspense>
          </EntityErrorBoundary>
        </div>
      </DialogContent>
    </Dialog>
  );
};
