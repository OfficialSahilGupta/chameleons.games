/**
 * Feature flags for Chameleons.
 *
 * To enable Modern Girgit mode, set in your .env:
 *   VITE_MODERN_GIRGIT_ENABLED=true
 *
 * When false (default), the locked "Not Available Yet" footer stays.
 * When true, the violet "Create Room" CTA is enabled and opens the Girgit lobby.
 */
export const MODERN_GIRGIT_ENABLED: boolean =
  import.meta.env.VITE_MODERN_GIRGIT_ENABLED === 'true';
