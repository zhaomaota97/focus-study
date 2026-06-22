'use client';

import { useEffect, useState } from 'react';
import { useLogto } from '@logto/react';

// Floating optional-login control. Signed out → "登录"; signed in → avatar initial + sign-out.
export function AccountButton() {
  const { isAuthenticated, isLoading, signIn, signOut, getIdTokenClaims } = useLogto();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    getIdTokenClaims()
      .then((c) => { if (!cancelled) setName(c?.username || c?.name || c?.email || '我'); })
      .catch(() => { if (!cancelled) setName('我'); });
    return () => { cancelled = true; };
  }, [isAuthenticated, getIdTokenClaims]);

  if (isLoading) return null;

  const onClick = () => {
    const { origin } = window.location;
    if (isAuthenticated) {
      if (window.confirm('退出登录？')) signOut(origin);
    } else {
      signIn(`${origin}/callback`);
    }
  };

  return (
    <button
      onClick={onClick}
      title={isAuthenticated ? `${name || '已登录'} · 点击退出` : '登录'}
      className="fixed bottom-5 right-5 z-50 flex h-10 min-w-10 items-center justify-center rounded-full border border-[#e7e1d4] bg-white/80 px-3 text-sm text-gray-600 shadow backdrop-blur transition-colors hover:text-gray-900"
    >
      {isAuthenticated ? (name && name.charAt(0).toUpperCase()) || '·' : '登录'}
    </button>
  );
}
