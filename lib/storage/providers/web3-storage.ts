import type { StorageProvider, UploadResult } from "../provider";
import { StorageProviderError } from "../provider";

export class Web3StorageProvider implements StorageProvider {
  name = "web3.storage";
  private apiKey: string;
  private gatewayUrl: string;

  constructor(apiKey: string, gatewayUrl: string = "https://dweb.link/ipfs/") {
    if (!apiKey) {
      throw new StorageProviderError(
        "API key is required for web3.storage",
        this.name,
        "MISSING_API_KEY"
      );
    }
    this.apiKey = apiKey;
    this.gatewayUrl = gatewayUrl;
  }

  async uploadJSON(data: unknown): Promise<UploadResult> {
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    return this.uploadBlob(blob, "archive.json");
  }

  async uploadBlob(blob: Blob, filename: string = "file"): Promise<UploadResult> {
    try {
      const formData = new FormData();
      formData.append("file", blob, filename);

      const response = await fetch("https://api.web3.storage/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new StorageProviderError(
          `Upload failed: ${response.statusText} - ${errorText}`,
          this.name,
          `HTTP_${response.status}`
        );
      }

      const result = await response.json();
      const cid = result.cid;

      if (!cid) {
        throw new StorageProviderError(
          "No CID returned from upload",
          this.name,
          "NO_CID"
        );
      }

      return {
        cid,
        url: this.getGatewayUrl(cid),
      };
    } catch (error) {
      if (error instanceof StorageProviderError) {
        throw error;
      }
      throw new StorageProviderError(
        `Upload error: ${error instanceof Error ? error.message : String(error)}`,
        this.name,
        "UPLOAD_ERROR"
      );
    }
  }

  getGatewayUrl(cid: string): string {
    return `${this.gatewayUrl}${cid}`;
  }
}
