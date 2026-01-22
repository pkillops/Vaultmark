import type { StorageProvider } from "./provider";
import { StorageProviderError } from "./provider";
import { Web3StorageProvider } from "./providers/web3-storage";
import { LighthouseProvider } from "./providers/lighthouse";

export * from "./provider";

export function createStorageProvider(
  providerName: string,
  apiKey: string,
  gatewayUrl?: string
): StorageProvider {
  switch (providerName.toLowerCase()) {
    case "web3.storage":
    case "web3":
      return new Web3StorageProvider(apiKey, gatewayUrl);
    case "lighthouse":
      return new LighthouseProvider(apiKey, gatewayUrl);
    default:
      throw new StorageProviderError(
        `Unknown storage provider: ${providerName}`,
        providerName,
        "UNKNOWN_PROVIDER"
      );
  }
}

export function getStorageProvider(): StorageProvider {
  const providerName = process.env.STORAGE_PROVIDER || "web3.storage";
  const apiKey = process.env.STORAGE_API_KEY || "";
  const gatewayUrl = process.env.IPFS_GATEWAY;

  if (!apiKey) {
    throw new StorageProviderError(
      "STORAGE_API_KEY environment variable is required",
      providerName,
      "MISSING_API_KEY"
    );
  }

  return createStorageProvider(providerName, apiKey, gatewayUrl);
}
