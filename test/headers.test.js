import test from "node:test";
import assert from "node:assert/strict";
import { auditHeaders, parseHeaders } from "../lib/headers.js";

const strong = `HTTP/2 200
strict-transport-security: max-age=63072000; includeSubDomains; preload
content-security-policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=()
cross-origin-opener-policy: same-origin
set-cookie: sid=abc; Path=/; Secure; HttpOnly; SameSite=Lax`;

test("hardened headers grade A+", () => {
  const r = auditHeaders(parseHeaders(strong));
  assert.equal(r.grade, "A+");
});

test("weak headers fail with reasons", () => {
  const r = auditHeaders(parseHeaders("Server: nginx/1.18.0\nX-Powered-By: Express\nSet-Cookie: session=1; Path=/\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true"));
  assert.equal(r.grade, "F");
  const byId = Object.fromEntries(r.checks.map((c) => [c.id, c]));
  assert.equal(byId.cors.status, "fail");
  assert.match(byId.cookies.message, /Secure/);
  assert.match(byId.disclosure.message, /nginx/);
});

test("parses repeated set-cookie headers", () => {
  const h = parseHeaders("Set-Cookie: a=1\nSet-Cookie: b=2");
  assert.equal(h.get("set-cookie").length, 2);
});
