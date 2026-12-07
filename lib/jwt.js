// JWT inspector. Decodes a token locally, audits its header and claims for
// common mistakes, and can verify or create HS256 signatures with Web Crypto.
// Tokens are never sent anywhere.

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64urlToBytes(s) {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function bytesToB64url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const jsonPart = (s, name) => {
  try {
    return JSON.parse(dec.decode(b64urlToBytes(s)));
  } catch {
    throw new Error(`The ${name} is not valid base64url-encoded JSON.`);
  }
};

/** Splits and decodes a compact JWS. Throws a plain-language Error on bad input. */
export function decodeJwt(token) {
  const t = token.trim().replace(/^Bearer\s+/i, "");
  const parts = t.split(".");
  if (parts.length !== 3) throw new Error(`A JWT has three dot-separated parts; this has ${parts.length}.`);
  return { header: jsonPart(parts[0], "header"), payload: jsonPart(parts[1], "payload"), signature: parts[2], parts };
}

const SENSITIVE = /pass(word)?|secret|ssn|social|card|cvv|iban|private|api[_-]?key/i;

/**
 * Audits a decoded token. `now` is seconds since the epoch (defaults to the current time).
 * Each finding has a level: "bad" (fix now), "warn" (review) or "good".
 */
export function auditJwt({ header, payload, signature }, now = Math.floor(Date.now() / 1000)) {
  const f = [];
  const alg = String(header.alg ?? "");
  if (!alg || alg.toLowerCase() === "none") f.push({ level: "bad", message: 'alg is "none": the token is unsigned and anyone can forge it. Reject these server-side.' });
  else if (/^HS/.test(alg)) f.push({ level: "warn", message: `${alg} uses a shared secret. Make sure it is at least 256 random bits and never ships to the browser.` });
  else if (/^(RS|PS|ES|EdDSA)/.test(alg)) f.push({ level: "good", message: `${alg} is an asymmetric algorithm: services can verify without holding the signing key.` });
  if (alg && alg.toLowerCase() !== "none" && !signature) f.push({ level: "bad", message: "The signature part is empty." });

  for (const h of ["jku", "x5u", "jwk"]) {
    if (header[h]) f.push({ level: "bad", message: `Header contains "${h}". Never fetch or trust keys named by the token itself; pin keys on the server.` });
  }
  if (typeof header.kid === "string" && /[./\\'";]/.test(header.kid)) f.push({ level: "warn", message: "kid contains path or quote characters. Treat it as untrusted input when looking up keys." });

  if (payload.exp === undefined) f.push({ level: "bad", message: "No exp claim: this token never expires." });
  else if (payload.exp < now) f.push({ level: "warn", message: `Expired ${ago(now - payload.exp)} ago.` });
  else f.push({ level: "good", message: `Expires in ${ago(payload.exp - now)}.` });

  if (payload.exp !== undefined && payload.iat !== undefined) {
    const life = payload.exp - payload.iat;
    if (life > 86400) f.push({ level: "warn", message: `Lifetime is ${ago(life)}. Access tokens are usually minutes to an hour; use refresh tokens for longer sessions.` });
  }
  if (payload.nbf !== undefined && payload.nbf > now) f.push({ level: "warn", message: "nbf is in the future, so the token is not valid yet." });
  if (payload.iat !== undefined && payload.iat > now + 60) f.push({ level: "warn", message: "iat is in the future. Check the issuer's clock." });
  if (!payload.iss) f.push({ level: "warn", message: "No iss claim. Verifiers should check who issued the token." });
  if (!payload.aud) f.push({ level: "warn", message: "No aud claim. Without an audience, a token for one service can be replayed against another." });

  const leaks = Object.keys(payload).filter((k) => SENSITIVE.test(k));
  if (leaks.length) f.push({ level: "bad", message: `Payload has sensitive-looking claims (${leaks.join(", ")}). JWT payloads are only encoded, not encrypted: anyone holding the token can read them.` });

  return f;
}

function ago(sec) {
  const s = Math.abs(sec);
  if (s < 120) return `${s} seconds`;
  if (s < 7200) return `${Math.round(s / 60)} minutes`;
  if (s < 172800) return `${Math.round(s / 3600)} hours`;
  return `${Math.round(s / 86400)} days`;
}

const hmacKey = (secret, usage) =>
  globalThis.crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);

/** Signs a header + payload with HS256 and returns the compact token. */
export async function signHs256(payload, secret, extraHeader = {}) {
  const head = bytesToB64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT", ...extraHeader })));
  const body = bytesToB64url(enc.encode(JSON.stringify(payload)));
  const sig = await globalThis.crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), enc.encode(`${head}.${body}`));
  return `${head}.${body}.${bytesToB64url(new Uint8Array(sig))}`;
}

/** True when the token's HS256 signature matches the secret. */
export async function verifyHs256(token, secret) {
  const [h, p, s] = token.trim().split(".");
  if (!s) return false;
  return globalThis.crypto.subtle.verify("HMAC", await hmacKey(secret, "verify"), b64urlToBytes(s), enc.encode(`${h}.${p}`));
}
