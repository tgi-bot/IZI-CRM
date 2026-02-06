/**
 * Route configuration
 * Centralized route definitions for the application
 */

export const ROUTE_PATHS = {
  auth: {
    base: '/auth',
    main: '/app',
    // Relative paths for nested routes
    relative: {
      register: 'register',
      password: 'password',
      otp: 'otp',
      onboarding: 'onboarding',
    },
  },
  crm: {
    orgs: '/orgs',
    clubs: '/clubs',
  },
} as const;
