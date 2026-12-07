# SecPath

### ▶️ Live: **[secpath.sjapathway.com](https://secpath.sjapathway.com)**

**Practical, defensive security tooling that runs entirely in your browser: password auditing, JWT inspection, security-header checks and Web Crypto encryption.**

SecPath is an open-source project by [SJA Pathway](https://sjapathway.com) for the **security engineering** track. It is built in the open by the community: pick a task, ship real security tooling, and build portfolio work people can actually use.

![SecPath hero: a vault dial of cipher glyphs locking into place](site/public/og.jpg)

## The problem it solves

Most teams ship auth, tokens and headers without a quick way to sanity-check them. Online checkers often want you to paste secrets into someone else's server, or they work by probing sites, which is the wrong habit to teach. SecPath takes the other route:

- **Client-side only.** Every tool runs in the page. Passwords, tokens and headers you paste never leave your machine.
- **Defensive by design.** SecPath analyses data you paste from systems you own. It never sends requests to, scans or probes any third-party target.
- **One library, tested.** The logic lives in `lib/` as plain ES modules with `node --test` coverage, and the live site imports the same files.

## The tools

| Tool | What it does | Code |
|---|---|---|
| **Password audit** | Estimates entropy and crack time for four attacker scenarios, spots common passwords, keyboard runs, years and personal details, and checks NIST SP 800-63B rules. Includes a CSPRNG passphrase generator. | `lib/password.js` |
| **JWT inspector** | Decodes a token locally and flags `alg: none`, missing or long expiry, `jku`/`x5u` key injection, missing `iss`/`aud` and sensitive claims. Verifies HS256 signatures with Web Crypto. | `lib/jwt.js` |
| **Header check** | Grades pasted response headers A+ to F: HSTS, CSP quality, clickjacking, nosniff, Referrer-Policy, Permissions-Policy, COOP, CORS, cookie flags and version leaks. | `lib/headers.js` |
| **Encrypt & hash** | AES-256-GCM encryption with PBKDF2-SHA256 (600,000 rounds) keys, SHA-2 digests and random tokens, using only the Web Crypto API. | `lib/crypto.js` |
| **Pentest checklists** | Starter checklist for testing systems you are authorised to test, mapped to OWASP WSTG ids. The interactive runner is on the task board. | `checklists/` |

All sample data in the demo is fictional.

## Run it locally

Works from a clean clone with Node 20 or newer.

```bash
git clone https://github.com/SJA-Pathway/SecPath.git
cd SecPath
npm test                 # library tests
npm run verify           # tests + task/issue checks + checklist parse + site build
cd site && npm install
npm run dev              # builds site/dist and serves it at http://localhost:8787
```

There are no environment variables and no secrets. Verification is local on purpose: run `npm run verify` before you push.

## Project layout

```
lib/                 the security library (ES modules, no dependencies)
  password.js        strength analysis, NIST checks, passphrase generator
  jwt.js             decode, audit, HS256 sign/verify
  headers.js         header parser and graded audit
  crypto.js          AES-GCM + PBKDF2, digests, random tokens
test/                node --test suites for every module
checklists/          pentest checklists (JSON)
scripts/
  verify-local.sh    the local verify pipeline
  make-issues.mjs    builds issues.json from tasks.json
  check-tasks.mjs    validates tasks.json and issues.json
site/
  public/            the static site (HTML, CSS, JS, images)
  scripts/build.mjs  copies public/, lib/ and tasks.json into dist/
  wrangler.jsonc     Cloudflare static-assets Worker "secpath"
tasks.json           the task board: 100 tasks
issues.json          the same tasks as GitHub issue payloads
```

## How the site and task board work

`site/scripts/build.mjs` copies `site/public/`, the repo's `lib/` and `tasks.json` into `site/dist/`, which Cloudflare serves as static assets at secpath.sjapathway.com. The demo imports `lib/` directly, so a fix to the library shows up on the site at the next deploy.

The task board renders `tasks.json`: filter by track (AI, web, content, design), feature, level and status. "Claim on GitHub" opens a pre-filled issue; "Taken?" searches for an existing one. When your PR ships a task, set its `status` to `"done"` in the same PR and run `npm run issues` if you changed any task text.

Deploy (maintainers): `cd site && npm run deploy`.

## Design notes

SecPath shares the SJA Pathway open-source family look with Cairn (WebPath), AIPath, Lifeloop (AppPath) and PlayPath: warm paper neutrals, SJA Pathway gold as the single accent, Fraunces for display, Instrument Sans for text and JetBrains Mono for code. Dark mode is a re-picked night palette, not an inversion, and follows your system setting with a toggle that remembers your choice. The hero is a vault dial: rings of hex glyphs spin and lock into alignment one by one while a scan sweep passes, then the padlock closes. Scroll reveals, skeleton loading states and every animation respect `prefers-reduced-motion`. The layout is phone first, with 44 px tap targets and visible focus states.

## Who can contribute

Contributing is completely free and open to everyone. This track is aimed at people with 2–3 years of security engineering experience. If you have strong projects, 1 year works too.

House rule: SecPath is defensive. Tools work client-side on data you paste from systems you own. Pull requests that add scanning or probing of third-party targets will not be merged.

1. Pick an open task on the [task board](https://secpath.sjapathway.com/#tasks). Good first issues are a gentle start.
2. Claim it on GitHub so nobody duplicates your work.
3. Fork, branch as `feat/<task-id>-short-name`, and open a PR with tests.
4. Mark the task done in `tasks.json` in the same PR.
5. Tag the maintainer on the PR and say hello on Discord.

## Monthly challenge

Make 50 meaningful commits this month and you'll get a certificate of appreciation, plus a feature on SJA Pathway's LinkedIn and website. Meaningful means real work: features, fixes, tests and docs. This is separate from the internship certificate and reference letter that come with the paid [internship plans](https://sjapathway.com/#pricing).

## Community

| | |
|---|---|
| Discord | [discord.gg/N2hvaYvQDS](https://discord.gg/N2hvaYvQDS) (100+ members) |
| WhatsApp channel | [SJA Pathway channel](https://whatsapp.com/channel/0029Vb6wksoL7UVaeAyIRA1N) (1,000+ followers) |
| GitHub | [github.com/SJA-Pathway/SecPath](https://github.com/SJA-Pathway/SecPath) |
| Website | [sjapathway.com](https://sjapathway.com) |
| Contact | info@sjapathway.com |

## Deployment

The live site at [secpath.sjapathway.com](https://secpath.sjapathway.com) is served by one shared Cloudflare Worker that hosts every SJA Pathway Path site. Its source is in [`SJA-Pathway/AIPath` → `hub/`](https://github.com/SJA-Pathway/AIPath/tree/main/hub). `npm run deploy` in `site/` builds `site/dist` locally; maintainers then deploy from the hub (`cd hub && node build.mjs && npx wrangler deploy`), which picks up this repo's `site/` build.

## Licence

MIT. See [LICENSE](LICENSE).
