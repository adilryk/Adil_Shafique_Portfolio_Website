export interface EncryptedSample {
  readonly ciphertext: string;
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

/**
 * Encrypts text with a throwaway AES-GCM key that cannot leave the browser.
 * Resolves to null where Web Crypto is unavailable, such as plain HTTP.
 */
export async function encryptSample(text: string): Promise<EncryptedSample | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null;
  try {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(text),
    );
    return { ciphertext: toBase64(new Uint8Array(encrypted)) };
  } catch {
    return null;
  }
}
