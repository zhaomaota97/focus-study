'use client';

import { useRouter } from 'next/navigation';
import { useHandleSignInCallback } from '@logto/react';

// Completes the Logto OIDC redirect, then returns to the home page.
export default function Callback() {
  const router = useRouter();
  useHandleSignInCallback(() => router.replace('/'));
  return (
    <div className="flex h-screen w-screen items-center justify-center text-sm text-gray-400">
      登录中…
    </div>
  );
}
