// Client-side encryption using Web Crypto API

export interface EncryptionParams {
  salt: Uint8Array;
  iv: Uint8Array;
  iterations: number;
}

export interface EncryptedData {
  ciphertext: string;
  salt: string;
  iv: string;
  iterations: number;
}

const PBKDF2_ITERATIONS = 100000;
const AES_KEY_LENGTH = 256;

async function deriveKey(
  password: string,
  salt: Uint8Array,
  iterations: number = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  const baseKey = await crypto.subtle.importKey(
    "raw",
    passwordBuffer,
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: AES_KEY_LENGTH },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptData(
  data: string,
  password: string
): Promise<EncryptedData> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKey(password, salt, PBKDF2_ITERATIONS);

  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    dataBuffer
  );

  // Convert to base64 for storage
  const ciphertext = btoa(String.fromCharCode(...new Uint8Array(encryptedBuffer)));
  const saltB64 = btoa(String.fromCharCode(...salt));
  const ivB64 = btoa(String.fromCharCode(...iv));

  return {
    ciphertext,
    salt: saltB64,
    iv: ivB64,
    iterations: PBKDF2_ITERATIONS,
  };
}

export async function decryptData(
  encryptedData: EncryptedData,
  password: string
): Promise<string> {
  // Decode from base64
  const ciphertextBuffer = Uint8Array.from(atob(encryptedData.ciphertext), (c) =>
    c.charCodeAt(0)
  );
  const salt = Uint8Array.from(atob(encryptedData.salt), (c) => c.charCodeAt(0));
  const iv = Uint8Array.from(atob(encryptedData.iv), (c) => c.charCodeAt(0));

  const key = await deriveKey(password, salt, encryptedData.iterations);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertextBuffer
  );

  const decoder = new TextDecoder();
  return decoder.decode(decryptedBuffer);
}

export async function encryptJSON(
  data: unknown,
  password: string
): Promise<EncryptedData> {
  const jsonString = JSON.stringify(data);
  return encryptData(jsonString, password);
}

export async function decryptJSON<T>(
  encryptedData: EncryptedData,
  password: string
): Promise<T> {
  const jsonString = await decryptData(encryptedData, password);
  return JSON.parse(jsonString) as T;
}
