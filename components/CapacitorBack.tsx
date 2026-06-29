'use client';

import { useEffect } from 'react';
import { useGraph } from '@/store/useGraph';

/**
 * 仅在 Capacitor 原生壳里生效：拦截 Android 返回键/侧滑。
 * 在某个学习会话里 → 返回首页；已在首页 → 退出 app。
 * 在普通浏览器中 isNativePlatform 为 false，整段不执行。
 */
export function CapacitorBack() {
  useEffect(() => {
    let remove = () => {};
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { App } = await import('@capacitor/app');
        const handle = await App.addListener('backButton', () => {
          const st = useGraph.getState();
          if (st.currentId) st.goHome();
          else App.exitApp();
        });
        remove = () => handle.remove();
      } catch {
        // 非原生环境或插件缺失，忽略
      }
    })();
    return () => remove();
  }, []);

  return null;
}
