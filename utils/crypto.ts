import * as Crypto from "expo-crypto";

/**
 * Hash a password using SHA-256 with a salt.
 * Format: "salt:hash"
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = Crypto.randomUUID();
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    salt + password
  );
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored hash.
 */
export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  const candidate = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    salt + password
  );
  return candidate === hash;
}