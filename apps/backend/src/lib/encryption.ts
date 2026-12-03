async function deriveKey(secret: string, purpose: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: new TextEncoder().encode(purpose) },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encrypt(secret: string, purpose: string, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(secret, purpose), new TextEncoder().encode(plaintext));
  return `${Buffer.from(iv).toString('base64')}.${Buffer.from(ciphertext).toString('base64')}`;
}

export async function decrypt(secret: string, purpose: string, encrypted: string): Promise<string> {
  const [iv, ciphertext] = encrypted.split('.').map((part) => new Uint8Array(Buffer.from(part, 'base64')));
  try {
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await deriveKey(secret, purpose), ciphertext);
    return new TextDecoder().decode(plaintext);
  } catch (cause) {
    throw new Error(`Could not decrypt ${purpose}: APPS_SECRET does not match the stored data`, { cause });
  }
}
