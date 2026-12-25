"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Next.js App Router + Zustand persist 水合安全钩子。
 * 使用 React 19 官方推荐的 useSyncExternalStore，消除 SSR 与客户端首次渲染不一致警告。
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
