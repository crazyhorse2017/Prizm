/// <reference types="vite/client" />

interface EyeDropperOpenOptions {
  signal?: AbortSignal;
}

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): {
    open(options?: EyeDropperOpenOptions): Promise<EyeDropperResult>;
  };
}

interface Window {
  EyeDropper?: EyeDropperConstructor;
}

/** A Markdown file under content/, parsed at build time by the prizm-content-markdown Vite plugin. */
declare module '*.md' {
  const file: { data: Record<string, unknown>; body: string };
  export default file;
}
