// Encryption utilities built only on the platform's Web Crypto API (browsers
// and Node 20+). No custom primitives: AES-256-GCM for confidentiality and
// integrity, PBKDF2-HMAC-SHA256 to stretch passphrases into keys.

import { b64urlToBytes, bytesToB64url } from "./jwt.js";

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

/** OWASP's 2023 recommendation for PBKDF2-HMAC-SHA256. */
export const PBKDF2_ITERATIONS = 600000;
export const FORMAT = "sp1";

export const toHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Hex digest of a UTF-8 string. alg: SHA-256, SHA-384 or SHA-512. */
export async function digest(text, alg = "SHA-256") {
  if (!["SHA-256", "SHA-384", "SHA-512"].includes(alg)) throw new Error(`Unsupported hash ${alg}. SHA-1 and MD5 are broken for security use.`);
  return toHex(await subtle().digest(alg, enc.encode(text)));
}

/** Cryptographically random bytes as base64url, e.g. for API tokens or CSRF secrets. */
export function randomToken(bytes = 32) {
  const b = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(b);
  return bytesToB64url(b);
}

async function deriveKey(passphrase, salt, iterations, usage) {
  const base = await subtle().importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return subtle().deriveKey({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, [usage]);
}

/**
 * Encrypts text with a passphrase. Output is one portable string:
 * sp1.<iterations>.<salt>.<iv>.<ciphertext+tag>, all base64url.
 */
export async function encryptText(plaintext, passphrase, iterations = PBKDF2_ITERATIONS) {
  if (!passphrase) throw new Error("Enter a passphrase first.");
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, iterations, "encrypt");
  const ct = await subtle().encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext));
  return [FORMAT, iterations, bytesToB64url(salt), bytesToB64url(iv), bytesToB64url(new Uint8Array(ct))].join(".");
}

/** Reverses encryptText. Throws a plain-language Error if the passphrase is wrong or the data was changed. */
export async function decryptText(packed, passphrase) {
  const [fmt, iter, salt, iv, ct] = packed.trim().split(".");
  if (fmt !== FORMAT || !ct) throw new Error("This doesn't look like SecPath ciphertext (it should start with sp1.).");
  const key = await deriveKey(passphrase, b64urlToBytes(salt), Number(iter), "decrypt");
  try {
    const pt = await subtle().decrypt({ name: "AES-GCM", iv: b64urlToBytes(iv) }, key, b64urlToBytes(ct));
    return dec.decode(pt);
  } catch {
    throw new Error("Couldn't decrypt: the passphrase is wrong or the ciphertext was modified.");
  }
}
