declare module 'twemoji-parser' {
  interface TwemojiEntity {
    url: string;
    indices: [number, number];
    text: string;
    type: string;
  }

  interface ParseOptions {
    assetType?: 'png' | 'svg';
    buildUrl?: (codepoints: string, assetType: string) => string;
  }

  export function parse(text: string, options?: ParseOptions): TwemojiEntity[];
  export function toCodePoint(surrogates: string, separator?: string): string;
}
