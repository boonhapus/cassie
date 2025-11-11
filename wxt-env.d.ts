/// <reference types="wxt/client" />

interface ImportMeta {
  glob<T = any>(
    pattern: string,
    options?: { eager?: boolean }
  ): Record<string, T>;
}

// Allow importing CSS files as raw strings
declare module '*.css?raw' {
  const content: string;
  export default content;
}
