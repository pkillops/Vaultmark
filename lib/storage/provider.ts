export interface UploadResult {
  cid: string;
  url?: string;
}

export interface StorageProvider {
  name: string;
  uploadJSON(data: unknown): Promise<UploadResult>;
  uploadBlob(blob: Blob, filename?: string): Promise<UploadResult>;
  pin?(cid: string): Promise<void>;
  getGatewayUrl(cid: string): string;
}

export class StorageProviderError extends Error {
  constructor(
    message: string,
    public provider: string,
    public code?: string
  ) {
    super(message);
    this.name = "StorageProviderError";
  }
}
