import type { StorageProvider, UploadResult } from "../provider";
import { StorageProviderError } from "../provider";

export class LighthouseProvider implements StorageProvider {
  name = "lighthouse";
  private apiKey: string;
  private gatewayUrl: string;

  constructor(apiKey: string, gatewayUrl: string = "https://gateway.lighthouse.storage/ipfs/") {
    if (!apiKey) {
      throw new StorageProviderError(
        "API key is required for Lighthouse",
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

      const response = await fetch("https://node.lighthouse.storage/api/v0/add", {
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
      const cid = result.Hash;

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

  async pin(cid: string): Promise<void> {
    try {
      const response = await fetch(`https://api.lighthouse.storage/api/v0/pin/${cid}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new StorageProviderError(
          `Pin failed: ${response.statusText}`,
          this.name,
          `HTTP_${response.status}`
        );
      }
    } catch (error) {
      if (error instanceof StorageProviderError) {
        throw error;
      }
      throw new StorageProviderError(
        `Pin error: ${error instanceof Error ? error.message : String(error)}`,
        this.name,
        "PIN_ERROR"
      );
    }
  }

  getGatewayUrl(cid: string): string {
    return `${this.gatewayUrl}${cid}`;
  }
}
