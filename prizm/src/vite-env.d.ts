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
