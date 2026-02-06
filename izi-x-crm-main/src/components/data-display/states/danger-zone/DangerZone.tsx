import React, { Fragment, forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { cn } from '@/src/components';
import { Card, CardContent } from '@/src/components';
import { Button } from '@/src/components';
import { Separator } from '@/src/components';
import { useIntl } from 'react-intl';

/**
 * Action definition for DangerZone
 */
export interface DangerZoneAction {
  title: string;
  description: string;
  buttonText: string;
  onAction: () => void;
  buttonIcon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
}
/**
 * Props for DangerZone component
 */
export interface DangerZoneProps extends HTMLAttributes<HTMLDivElement> {
  /** Title text (default: localized "Danger Zone") */
  title?: string;
  /** Description text (default: localized warning message) */
  description?: string;
  /** Array of dangerous actions to display */
  actions: DangerZoneAction[];
}

/**
 * DangerZone component
 * Displays a warning section for irreversible actions
 *
 * @param props - Component props
 * @param props.title - Title text (default: localized "Danger Zone")
 * @param props.description - Description text (default: localized warning message)
 * @param props.actions - Array of dangerous actions to display
 * @returns Danger zone component
 *
 * @example
 * ```tsx
 * <DangerZone
 *   actions={[
 *     {
 *       title: "Delete Account",
 *       description: "This will permanently delete your account",
 *       buttonText: "Delete",
 *       onAction: handleDelete
 *     }
 *   ]}
 * />
 * ```
 */
const DangerZone = forwardRef<HTMLDivElement, DangerZoneProps>(
  ({ className, title, description, actions, ...props }, ref) => {
    const intl = useIntl();
    const localizedTitle = title ?? intl.formatMessage({ id: 'dangerZone.title' });
    const localizedDescription =
      description ?? intl.formatMessage({ id: 'dangerZone.description' });

    return (
      <Card
        ref={ref}
        className={cn(
          'border-destructive/50 bg-destructive/10 text-destructive dark:border-destructive dark:bg-destructive/20',
          className
        )}
        {...props}
      >
        <CardContent className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold mb-2 text-destructive">{localizedTitle}</h3>
            <p className="text-sm text-foreground dark:text-white">{localizedDescription}</p>
          </div>

          {actions.map((action, index) => (
            <Fragment key={index}>
              {index > 0 && <Separator />}
              <div className="flex items-center justify-between pt-4 first:pt-0">
                <div className="flex-1">
                  <h4 className="font-semibold mb-1 text-foreground dark:text-white">
                    {action.title}
                  </h4>
                  <p className="text-sm text-foreground dark:text-white">{action.description}</p>
                </div>
                <Button
                  variant="destructive"
                  onClick={action.onAction}
                  disabled={action.disabled}
                  loading={action.loading}
                  className="ml-4"
                >
                  {action.buttonIcon || <Trash2 className="h-4 w-4" />}
                  {action.buttonText}
                </Button>
              </div>
            </Fragment>
          ))}
        </CardContent>
      </Card>
    );
  }
);

DangerZone.displayName = 'DangerZone';

export { DangerZone };
