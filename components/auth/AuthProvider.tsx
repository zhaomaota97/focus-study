'use client';

import { LogtoProvider } from '@logto/react';
import { logtoConfig } from '@/lib/logto';

// Client-side Logto context for the whole app. Login is optional (not enforced).
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <LogtoProvider config={logtoConfig}>{children}</LogtoProvider>;
}
