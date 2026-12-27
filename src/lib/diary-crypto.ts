// End-to-end encryption: the passphrase and the keys never leave the browser.
// A random data key encrypts the entries; the passphrase only wraps that key, so it can be changed later.

const ITERATIONS = 600_000; // OWASP recommendation for PBKDF2-SHA256
const AES = { name: "AES-GCM", length: 256 } as const;

export type Sealed = { iv: string; data: string };
export type WrappedKey = Sealed & { salt: string };

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function passphraseKey(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, material, AES, false, ["wrapKey", "unwrapKey"]);
}

export async function createDiaryKey(passphrase: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const extractable = await crypto.subtle.generateKey(AES, true, ["encrypt", "decrypt"]);
  const data = await crypto.subtle.wrapKey("raw", extractable, await passphraseKey(passphrase, salt), { name: "AES-GCM", iv });
  const wrapped: WrappedKey = { salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
  return { wrapped, key: await openDiaryKey(passphrase, wrapped) };
}

/** Throws when the passphrase is wrong. */
export async function openDiaryKey(passphrase: string, { salt, iv, data }: WrappedKey) {
  const wrappingKey = await passphraseKey(passphrase, fromBase64(salt));
  return crypto.subtle.unwrapKey("raw", fromBase64(data), wrappingKey, { name: "AES-GCM", iv: fromBase64(iv) }, AES, false, ["encrypt", "decrypt"]);
}

// `context` is authenticated, so a ciphertext moved to another entry or date fails to open.
export async function seal(key: CryptoKey, value: unknown, context: string): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(context) };
  const data = await crypto.subtle.encrypt(params, key, new TextEncoder().encode(JSON.stringify(value)));
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

export async function unseal<T>(key: CryptoKey, { iv, data }: Sealed, context: string): Promise<T> {
  const params = { name: "AES-GCM", iv: fromBase64(iv), additionalData: new TextEncoder().encode(context) };
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(params, key, fromBase64(data))));
}
