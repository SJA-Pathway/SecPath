import test from "node:test";
import assert from "node:assert/strict";
import { auditJwt, decodeJwt, signHs256, verifyHs256 } from "../lib/jwt.js";

const now = 1_800_000_000;

test("sign, decode and verify HS256", async () => {
  const t = await signHs256({ sub: "u_1", iss: "demo", aud: "api", iat: now, exp: now + 900 }, "s3cret-demo-key");
  const d = decodeJwt(t);
  assert.equal(d.header.alg, "HS256");
  assert.equal(d.payload.sub, "u_1");
  assert.equal(await verifyHs256(t, "s3cret-demo-key"), true);
  assert.equal(await verifyHs256(t, "wrong"), false);
});

test("flags alg none, missing exp and sensitive claims", () => {
  const f = auditJwt({ header: { alg: "none" }, payload: { password: "x" }, signature: "" }, now);
  const text = f.map((x) => x.message).join(" ");
  assert.match(text, /unsigned/);
  assert.match(text, /never expires/);
  assert.match(text, /sensitive-looking/);
});

test("flags jku header and long lifetime", () => {
  const f = auditJwt({ header: { alg: "RS256", jku: "https://keys.example.test" }, payload: { iat: now, exp: now + 86400 * 30, iss: "a", aud: "b" }, signature: "x" }, now);
  assert.ok(f.some((x) => x.level === "bad" && x.message.includes("jku")));
  assert.ok(f.some((x) => x.message.includes("Lifetime")));
});

test("rejects malformed tokens with a readable error", () => {
  assert.throws(() => decodeJwt("abc.def"), /three dot-separated parts/);
});
