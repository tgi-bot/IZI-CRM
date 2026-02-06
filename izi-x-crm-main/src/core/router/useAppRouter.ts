import { useCallback } from 'react';
import { useNavigate, type NavigateOptions } from 'react-router-dom';
import { ROUTE_PATHS } from './routes.config';
import { routeBuild } from './builders';

/**
 * useAppRouter hook
 * Provides centralized routing API with paths and navigation methods
 *
 * @returns Router object with paths and navigate methods
 */
export function useAppRouter() {
  const navigate = useNavigate();

  const buildAuthPath = useCallback(
    (relativePath: string): string => `${ROUTE_PATHS.auth.base}/${relativePath}`,
    []
  );

  const navigateTo = useCallback(
    (path: string, options?: NavigateOptions): void => {
      void navigate(path, options);
    },
    [navigate]
  );

  return {
    build: routeBuild,
    navigate: {
      // Auth routes
      auth: {
        base: (options?: NavigateOptions) => navigateTo(ROUTE_PATHS.auth.base, options),
        register: (options?: NavigateOptions) =>
          navigateTo(buildAuthPath(ROUTE_PATHS.auth.relative.register), options),
        password: (options?: NavigateOptions) =>
          navigateTo(buildAuthPath(ROUTE_PATHS.auth.relative.password), options),
        otp: (options?: NavigateOptions) =>
          navigateTo(buildAuthPath(ROUTE_PATHS.auth.relative.otp), options),
        onboarding: (options?: NavigateOptions) =>
          navigateTo(buildAuthPath(ROUTE_PATHS.auth.relative.onboarding), options),
        main: (options?: NavigateOptions) => navigateTo(ROUTE_PATHS.auth.main, options),
      },
      organizationClubs: (organizationId: string, options?: NavigateOptions) =>
        navigateTo(routeBuild.crm.org(organizationId, 'clubs'), options),
      // CRM routes
      crmOrgs: (options?: NavigateOptions) => navigateTo(ROUTE_PATHS.crm.orgs, options),
      crmClubs: (options?: NavigateOptions) => navigateTo(ROUTE_PATHS.crm.clubs, options),
      // Entity routes with ID
      organization: (organizationId: string, options?: NavigateOptions) => {
        navigateTo(routeBuild.crm.org(organizationId), options);
      },
      club: (clubId: string, options?: NavigateOptions) => {
        navigateTo(routeBuild.crm.club(clubId), options);
      },
    },
  };
}
