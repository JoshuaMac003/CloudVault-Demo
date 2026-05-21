/** Demo mode is on by default — no MongoDB/Redis/backend required. */
export const isDemoMode = import.meta.env.VITE_DEMO_MODE !== 'false';

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@cloudvault.demo', password: 'password123' },
  user: { email: 'user@cloudvault.demo', password: 'password123' },
} as const;
