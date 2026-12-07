// Security headers checker. Paste the response headers from your own app
// (browser devtools or `curl -sI https://your-app`) and get a graded report.
// It reads text only: it never makes a request to any site.

/** Parses raw header text into a Map of lowercase name -> array of values. */
export function parseHeaders(text) {
  const map = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^HTTP\/\S+\s+\d{3}/i.test(line)) continue;
    const i = line.indexOf(":");
    if (i < 1) continue;
    const name = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(value);
  }
  return map;
}

/** Splits a CSP into a Map of directive -> source list. */
export function parseCsp(value) {
  const out = new Map();
  for (const part of value.split(";")) {
    const [name, ...sources] = part.trim().split(/\s+/);
    if (name) out.set(name.toLowerCase(), sources);
  }
  return out;
}

const get = (h, name) => (h.get(name) || [])[0];

/**
 * Audits parsed headers. Returns { score, grade, checks } where each check is
 * { id, name, status: "pass" | "warn" | "fail" | "info", points, max, message }.
 */
export function auditHeaders(h) {
  const checks = [];
  const add = (id, name, max, points, status, message) => checks.push({ id, name, max, points, status, message });

  // Strict-Transport-Security
  const hsts = get(h, "strict-transport-security");
  if (!hsts) add("hsts", "Strict-Transport-Security", 20, 0, "fail", "Missing. Browsers may connect over plain HTTP first. Add max-age=31536000; includeSubDomains.");
  else {
    const age = Number((hsts.match(/max-age=(\d+)/i) || [])[1] || 0);
    const sub = /includesubdomains/i.test(hsts);
    if (age < 15552000) add("hsts", "Strict-Transport-Security", 20, 10, "warn", `max-age is ${age}s. Use at least 15552000 (180 days), ideally 31536000.`);
    else add("hsts", "Strict-Transport-Security", 20, sub ? 20 : 16, sub ? "pass" : "warn", sub ? "Long max-age with includeSubDomains." : "Good max-age. Add includeSubDomains once every subdomain serves HTTPS.");
  }

  // Content-Security-Policy
  const cspRaw = get(h, "content-security-policy");
  let csp = new Map();
  if (!cspRaw) {
    const ro = get(h, "content-security-policy-report-only");
    add("csp", "Content-Security-Policy", 25, ro ? 6 : 0, "fail", ro ? "Only a report-only policy is set. It logs but blocks nothing; enforce it once reports are clean." : "Missing. A CSP is the strongest defence against cross-site scripting.");
  } else {
    csp = parseCsp(cspRaw);
    const script = csp.get("script-src") || csp.get("default-src") || [];
    const issues = [];
    if (!csp.has("default-src") && !csp.has("script-src")) issues.push("no default-src or script-src");
    if (script.includes("'unsafe-inline'") && !script.some((s) => /^'(nonce|sha\d+)-/.test(s))) issues.push("'unsafe-inline' scripts");
    if (script.includes("'unsafe-eval'")) issues.push("'unsafe-eval'");
    if (script.some((s) => s === "*" || s === "https:" || s === "http:")) issues.push("wildcard script sources");
    if (!csp.has("object-src") && !(csp.get("default-src") || []).includes("'none'")) issues.push("no object-src 'none'");
    if (!csp.has("base-uri")) issues.push("no base-uri");
    const pts = Math.max(5, 25 - issues.length * 5);
    add("csp", "Content-Security-Policy", 25, pts, issues.length ? "warn" : "pass", issues.length ? `Present, but has ${issues.join(", ")}.` : "Strict policy with no unsafe sources.");
  }

  // Clickjacking
  const xfo = (get(h, "x-frame-options") || "").toUpperCase();
  if (csp.has("frame-ancestors")) add("frame", "Clickjacking protection", 10, 10, "pass", "CSP frame-ancestors controls who can frame the page.");
  else if (xfo === "DENY" || xfo === "SAMEORIGIN") add("frame", "Clickjacking protection", 10, 9, "pass", `X-Frame-Options: ${xfo}. Consider CSP frame-ancestors, its modern replacement.`);
  else add("frame", "Clickjacking protection", 10, 0, "fail", "Neither X-Frame-Options nor CSP frame-ancestors is set, so any site can frame this page.");

  // nosniff
  const xcto = get(h, "x-content-type-options");
  add("xcto", "X-Content-Type-Options", 10, xcto?.toLowerCase() === "nosniff" ? 10 : 0, xcto?.toLowerCase() === "nosniff" ? "pass" : "fail", xcto?.toLowerCase() === "nosniff" ? "nosniff is set." : "Set X-Content-Type-Options: nosniff so browsers don't guess content types.");

  // Referrer-Policy
  const rp = (get(h, "referrer-policy") || "").toLowerCase();
  const goodRp = ["no-referrer", "same-origin", "strict-origin", "strict-origin-when-cross-origin"];
  if (!rp) add("referrer", "Referrer-Policy", 10, 4, "warn", "Not set. Browsers default to strict-origin-when-cross-origin, but set it explicitly.");
  else if (rp.split(",").some((v) => goodRp.includes(v.trim()))) add("referrer", "Referrer-Policy", 10, 10, "pass", `${rp} keeps full URLs from leaking to other sites.`);
  else add("referrer", "Referrer-Policy", 10, 2, "fail", `${rp} can leak full URLs, including tokens in query strings, to other sites.`);

  // Permissions-Policy
  const pp = get(h, "permissions-policy");
  add("permissions", "Permissions-Policy", 5, pp ? 5 : 0, pp ? "pass" : "warn", pp ? "Browser features are restricted." : "Not set. Turn off features you don't use, e.g. camera=(), microphone=(), geolocation=().");

  // COOP
  const coop = get(h, "cross-origin-opener-policy");
  add("coop", "Cross-Origin-Opener-Policy", 5, coop ? 5 : 0, coop ? "pass" : "warn", coop ? `${coop} isolates this window from cross-origin popups.` : "Not set. same-origin isolates the page from cross-origin windows.");

  // CORS
  const acao = get(h, "access-control-allow-origin");
  const acac = (get(h, "access-control-allow-credentials") || "").toLowerCase() === "true";
  if (acao === "*" && acac) add("cors", "CORS", 10, 0, "fail", "Allow-Origin * with credentials is rejected by browsers and signals a misconfigured CORS layer.");
  else if (acao === "*") add("cors", "CORS", 10, 7, "warn", "Allow-Origin is *. Fine for public, unauthenticated data; never for user data.");
  else add("cors", "CORS", 10, 10, "pass", acao ? `Restricted to ${acao}.` : "No cross-origin access granted.");

  // Cookies
  const cookies = h.get("set-cookie") || [];
  if (cookies.length) {
    const bad = [];
    for (const c of cookies) {
      const name = c.split("=")[0];
      const miss = [];
      if (!/;\s*secure/i.test(c)) miss.push("Secure");
      if (!/;\s*httponly/i.test(c)) miss.push("HttpOnly");
      if (!/;\s*samesite=/i.test(c)) miss.push("SameSite");
      if (miss.length) bad.push(`${name} (no ${miss.join(", ")})`);
    }
    add("cookies", "Cookie flags", 15, bad.length ? Math.max(0, 15 - bad.length * 6) : 15, bad.length ? "fail" : "pass", bad.length ? `Fix: ${bad.join("; ")}.` : "Every cookie is Secure, HttpOnly and SameSite.");
  }

  // X-XSS-Protection (deprecated)
  const xxss = (get(h, "x-xss-protection") || "").trim();
  if (/^1\b/.test(xxss)) {
    add("xxss", "X-XSS-Protection", 0, 0, "info", "Deprecated and can introduce issues in old browsers. Set X-XSS-Protection: 0 or remove it.");
  } else {
    add("xxss", "X-XSS-Protection", 0, 0, "pass", xxss ? "Disabled (0), as recommended." : "Absent (recommended; X-XSS-Protection is deprecated).");
  }

  // Information disclosure
  const leaks = [];
  const server = get(h, "server");
  if (server && /\d/.test(server)) leaks.push(`Server: ${server}`);
  for (const n of ["x-powered-by", "x-aspnet-version", "x-aspnetmvc-version"]) if (get(h, n)) leaks.push(`${n}: ${get(h, n)}`);
  add("disclosure", "Version disclosure", 5, leaks.length ? 0 : 5, leaks.length ? "warn" : "pass", leaks.length ? `Remove version details: ${leaks.join("; ")}.` : "No server version details exposed.");

  const max = checks.reduce((n, c) => n + c.max, 0);
  const got = checks.reduce((n, c) => n + c.points, 0);
  const score = Math.round((100 * got) / max);
  const grade = score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  return { score, grade, checks };
}
