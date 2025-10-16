/// <reference types="wxt/client" />

interface ImportMeta {
  glob<T = any>(
    pattern: string,
    options?: { eager?: boolean }
  ): Record<string, T>;
}
