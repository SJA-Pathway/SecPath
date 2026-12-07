import { analyzePassword, generatePassphrase } from "./lib/password.js";
import { auditJwt, decodeJwt, signHs256, verifyHs256 } from "./lib/jwt.js";
import { auditHeaders, parseHeaders } from "./lib/headers.js";
import { decryptText, digest, encryptText, randomToken } from "./lib/crypto.js";
import { esc, initBoard } from "./board.js";

const $ = (s) => document.querySelector(s);
const findings = (list) => `<ul class="findings">${list.map((f) => `<li class="${f.level}">${esc(f.message)}</li>`).join("")}</ul>`;
const errorBox = (msg) => `<div class="err"><p>${esc(msg)}</p></div>`;
const skeleton = `<div class="skeleton-block" aria-hidden="true"><span></span><span></span><span></span></div>`;

// ------------------------------------------------------------ Tabs
document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== `panel-${b.dataset.tool}`));
}));

// ------------------------------------------------------- Password audit
const LVL = ["var(--bad)", "var(--bad)", "var(--warn)", "var(--good)", "var(--good)"];
function runPw() {
  const pw = $("#pw").value;
  if (!pw) { $("#pw-out").innerHTML = `<p class="empty">Type a password to see how it holds up. It is checked on this page only.</p>`; return; }
  const r = analyzePassword(pw, { userInputs: $("#pw-user").value.split(",") });
  $("#pw-out").innerHTML = `
    <div class="verdict"><div><b style="color:${LVL[r.score]}">${r.label}</b><small>${r.entropyBits} bits of estimated entropy · ${r.length} characters</small></div></div>
    <div class="meter" style="--lvl:${LVL[r.score]}">${[0, 1, 2, 3, 4].map((i) => `<span class="${i <= r.score ? "on" : ""}"></span>`).join("")}</div>
    <h4>Time to crack</h4>
    <dl class="kv">
      <dt>Online, rate-limited login</dt><dd>${r.crackTimes.onlineThrottled}</dd>
      <dt>Online, no rate limit</dt><dd>${r.crackTimes.onlineFast}</dd>
      <dt>Stolen database, bcrypt/argon2</dt><dd>${r.crackTimes.offlineSlowHash}</dd>
      <dt>Stolen database, fast unsalted hash</dt><dd>${r.crackTimes.offlineFastHash}</dd>
    </dl>
    <h4>What we found</h4>${findings(r.findings.length ? r.findings : [{ level: "info", message: "No obvious patterns. Length is now what matters most." }])}
    <h4>NIST SP 800-63B checks</h4>
    <ul class="checklist">${r.policy.map((p) => `<li class="${p.pass ? "ok" : ""}">${esc(p.rule)}</li>`).join("")}</ul>`;
}
$("#pw").addEventListener("input", runPw);
$("#pw-user").addEventListener("input", runPw);
$("#pw-show").addEventListener("click", (e) => {
  const show = $("#pw").type === "password";
  $("#pw").type = show ? "text" : "password";
  e.currentTarget.textContent = show ? "Hide" : "Show";
  e.currentTarget.setAttribute("aria-pressed", String(show));
});
$("#pw-gen").addEventListener("click", () => { $("#pw").value = generatePassphrase(5); $("#pw").type = "text"; $("#pw-show").textContent = "Hide"; runPw(); });
document.querySelectorAll("[data-pw]").forEach((b) => b.addEventListener("click", () => { $("#pw").value = b.dataset.pw; runPw(); }));

// ------------------------------------------------------- JWT inspector
const DEMO_SECRET = "demo-only-secret-0f9c2e7a5b13d846";
const now = () => Math.floor(Date.now() / 1000);
async function sampleJwt(kind) {
  if (kind === "good") {
    $("#jwt").value = await signHs256({ iss: "https://auth.larkspur.example", aud: "orders-api", sub: "usr_7Q2K", scope: "orders:read", iat: now() - 120, exp: now() + 780 }, DEMO_SECRET, { kid: "2026-12" });
    $("#jwt-secret").value = DEMO_SECRET;
  } else {
    $("#jwt").value = await signHs256({ sub: "usr_7Q2K", name: "Jordan Vale", role: "admin", password: "hunter2", iat: now() - 86400 * 3 }, "secret", { jku: "https://keys.larkspur.example/jwks.json" });
    $("#jwt-secret").value = "";
  }
  runJwt();
}
async function runJwt() {
  const token = $("#jwt").value.trim();
  if (!token) { $("#jwt-out").innerHTML = `<p class="empty">Paste a token, or load a sample above.</p>`; return; }
  let d;
  try { d = decodeJwt(token); } catch (e) { $("#jwt-out").innerHTML = errorBox(e.message); return; }
  const f = auditJwt(d);
  const secret = $("#jwt-secret").value;
  if (secret && d.header.alg === "HS256") {
    const ok = await verifyHs256(token, secret);
    f.unshift(ok ? { level: "good", message: "Signature verified with the secret you entered." } : { level: "bad", message: "Signature does NOT match that secret. Treat the token as forged." });
  }
  const bad = f.filter((x) => x.level === "bad").length, warn = f.filter((x) => x.level === "warn").length;
  const [h, p, s] = d.parts;
  $("#jwt-out").innerHTML = `
    <div class="verdict"><div><b style="color:${bad ? "var(--bad)" : warn > 2 ? "var(--warn)" : "var(--good)"}">${bad ? `${bad} critical issue${bad > 1 ? "s" : ""}` : warn ? `${warn} thing${warn > 1 ? "s" : ""} to review` : "Looks healthy"}</b><small>${esc(d.header.alg ?? "no alg")} · ${Object.keys(d.payload).length} claims</small></div></div>
    <div class="jwt-parts"><span class="h">${esc(h)}</span>.<span class="p">${esc(p)}</span>.<span class="s">${esc(s || "(empty)")}</span></div>
    <h4>Findings</h4>${findings(f)}
    <h4>Header</h4><pre class="result">${esc(JSON.stringify(d.header, null, 2))}</pre>
    <h4>Payload</h4><pre class="result">${esc(JSON.stringify(d.payload, null, 2))}</pre>`;
}
$("#jwt-run").addEventListener("click", runJwt);
$("#jwt-good").addEventListener("click", () => sampleJwt("good"));
$("#jwt-bad").addEventListener("click", () => sampleJwt("bad"));
$("#jwt-secret").addEventListener("change", runJwt);

// ------------------------------------------------------- Header check
const WEAK = `HTTP/1.1 200 OK
Server: nginx/1.18.0
X-Powered-By: Express 4.17.1
Content-Type: text/html; charset=utf-8
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true
Set-Cookie: session=9f8e7d6c; Path=/
Strict-Transport-Security: max-age=3600
Referrer-Policy: unsafe-url`;
const STRONG = `HTTP/2 200
content-type: text/html; charset=utf-8
strict-transport-security: max-age=63072000; includeSubDomains; preload
content-security-policy: default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=()
cross-origin-opener-policy: same-origin
set-cookie: __Host-sid=4b1c; Path=/; Secure; HttpOnly; SameSite=Lax`;
function runHdr() {
  const text = $("#hdr").value;
  const h = parseHeaders(text);
  if (!h.size) { $("#hdr-out").innerHTML = text.trim() ? errorBox("No headers found. Paste lines like Name: value, one per line.") : `<p class="empty">Paste response headers from your own app, or load a sample.</p>`; return; }
  const r = auditHeaders(h);
  $("#hdr-out").innerHTML = `
    <div class="verdict"><div class="grade" style="--p:${r.score}"><span>${r.grade}</span></div><div><b>${r.score} / 100</b><small>${r.checks.filter((c) => c.status === "pass").length} of ${r.checks.length} checks pass</small></div></div>
    <ul class="findings">${r.checks.map((c) => `<li class="${c.status}"><span class="pts">${c.points}/${c.max}</span><strong>${esc(c.name)}</strong>${esc(c.message)}</li>`).join("")}</ul>`;
}
$("#hdr-run").addEventListener("click", runHdr);
$("#hdr-weak").addEventListener("click", () => { $("#hdr").value = WEAK; runHdr(); });
$("#hdr-strong").addEventListener("click", () => { $("#hdr").value = STRONG; runHdr(); });

// ------------------------------------------------------- Encrypt & hash
const out = (title, value, note) => {
  $("#enc-out").innerHTML = `<div class="result-head"><h4>${esc(title)}</h4><button class="btn small" type="button" id="enc-copy">Copy</button></div><pre class="result" id="enc-val">${esc(value)}</pre>${note ? `<p class="fine" style="margin-top:12px">${note}</p>` : ""}`;
  $("#enc-copy").addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(value); e.target.textContent = "Copied"; } catch { e.target.textContent = "Select and copy"; } });
};
async function busy(fn) {
  $("#enc-out").innerHTML = `<p class="fine" style="margin-bottom:12px">Deriving a key with 600,000 PBKDF2 rounds…</p>${skeleton}`;
  try { await fn(); } catch (e) { $("#enc-out").innerHTML = errorBox(e.message); }
}
$("#enc-go").addEventListener("click", () => busy(async () => {
  const packed = await encryptText($("#enc-text").value, $("#enc-pass").value);
  out("Ciphertext", packed, "Paste this back into the Text box and press <b>Decrypt</b> with the same passphrase. Change one character and decryption fails: GCM detects tampering.");
}));
$("#dec-go").addEventListener("click", () => busy(async () => out("Plaintext", await decryptText($("#enc-text").value, $("#enc-pass").value), "Decrypted and integrity-checked.")));
$("#hash-go").addEventListener("click", async () => out("SHA-256", await digest($("#enc-text").value), "Hashes check integrity. Never use a plain hash to store passwords; use argon2id or bcrypt."));
$("#tok-go").addEventListener("click", () => out("256-bit random token", randomToken(32), "From the browser's CSPRNG. Good for API keys, CSRF secrets and HS256 signing keys."));

// ------------------------------------------------------- Init
initBoard({ repo: "https://github.com/SJA-Pathway/SecPath", site: "secpath.sjapathway.com" });
$("#hdr").value = WEAK;
runPw();
runHdr();
sampleJwt("bad").catch(() => { $("#jwt-out").innerHTML = errorBox("This browser doesn't support Web Crypto, so the JWT samples can't be signed here."); });
$("#enc-out").innerHTML = `<p class="empty">Press Encrypt to turn the text into a portable sp1 ciphertext, or try a hash or random token.</p>`;
