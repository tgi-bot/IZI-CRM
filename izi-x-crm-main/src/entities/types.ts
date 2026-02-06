// IMPORTANT:
// Avoid importing from the `@/src/core` barrel here to prevent circular runtime deps:
// `core -> nav-stack -> entityRegistry -> entities/types -> core`.
export { EntityType } from '@/src/core/nav-stack/entityTypes';
