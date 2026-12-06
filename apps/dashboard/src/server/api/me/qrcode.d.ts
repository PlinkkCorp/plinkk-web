declare module "qrcode" {
  export interface QRCodeToDataURLOptions {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export interface QRCodeToStringOptions {
    type?: "svg" | "utf8" | "terminal";
    width?: number;
    margin?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export interface QRCodeToBufferOptions {
    type?: "png";
    width?: number;
    margin?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export interface QRCodeCreateOptions {
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    version?: number;
  }

  export interface QRCodeInstance {
    modules: {
      size: number;
      data: Uint8Array;
      get(row: number, col: number): number;
    };
  }

  const QRCode: {
    create(text: string, options?: QRCodeCreateOptions): QRCodeInstance;
    toDataURL(text: string, options?: QRCodeToDataURLOptions): Promise<string>;
    toString(text: string, options?: QRCodeToStringOptions): Promise<string>;
    toBuffer(text: string, options?: QRCodeToBufferOptions): Promise<Buffer>;
  };

  export default QRCode;
}
