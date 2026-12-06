declare module "marked" {
  export interface MarkedOptions {
    [key: string]: unknown;
  }
  export const marked: {
    (src: string, options?: MarkedOptions): string;
    parse(src: string, options?: MarkedOptions): string | Promise<string>;
  };
}
