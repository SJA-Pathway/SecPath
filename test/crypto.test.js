import test from "node:test";
import assert from "node:assert/strict";
import { decryptText, digest, encryptText, randomToken } from "../lib/crypto.js";

test("sha-256 matches a known vector", async () => {
  assert.equal(await digest("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("refuses broken hashes", async () => {
  await assert.rejects(digest("x", "SHA-1"), /broken/);
});

test("encrypt then decrypt round-trips, wrong passphrase fails", async () => {
  const packed = await encryptText("meet at the north gate", "pass phrase", 1000);
  assert.match(packed, /^sp1\.1000\./);
  assert.equal(await decryptText(packed, "pass phrase"), "meet at the north gate");
  await assert.rejects(decryptText(packed, "nope"), /passphrase is wrong/);
});

test("random tokens are unique and url-safe", () => {
  const a = randomToken(), b = randomToken();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
});
