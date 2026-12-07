// Password strength auditor. Estimates guessability from length, character
// variety and common patterns, then checks the result against NIST SP 800-63B
// style rules. Pure functions: nothing leaves the caller's machine.

// A short list of the passwords attackers try first. Contributors: see
// SEC-014 on the task board for swapping this for a bigger, compressed list.
export const COMMON = new Set(`123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 abc123
password1 1234 iloveyou 000000 qwerty123 1q2w3e4r dragon monkey letmein football baseball welcome
admin login princess sunshine master shadow superman trustno1 passw0rd hello freedom whatever
qazwsx michael 654321 jesus ninja mustang password123 starwars 121212 zaq12wsx 1qaz2wsx charlie
donald access flower hottie loveme batman zxcvbnm asdfgh secret summer winter spring autumn
changeme default p@ssw0rd p@ssword welcome1 admin123 root toor test test123 guest qwertyuiop
asdfghjkl 987654321 1q2w3e 7777777 666666 football1 computer killer pepper hunter2 matrix soccer`.split(/\s+/));

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
const ALPHA = "abcdefghijklmnopqrstuvwxyz";
const LEET = { "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t" };

const log2 = (x) => Math.log(x) / Math.LN2;

/** Size of the character pool a brute-force attacker would need for this password. */
export function poolSize(pw) {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  return pool || 1;
}

const unleet = (s) => s.toLowerCase().replace(/[@43!1057$]/g, (c) => LEET[c] ?? c);

/** Finds runs like "abcd", "4321" or "asdf" of length >= 4. */
export function findSequences(pw) {
  const s = pw.toLowerCase();
  const found = [];
  for (const src of [ALPHA, ...KEYBOARD_ROWS]) {
    for (const dir of [src, [...src].reverse().join("")]) {
      for (let len = Math.min(s.length, dir.length); len >= 4; len--) {
        for (let i = 0; i + len <= dir.length; i++) {
          const run = dir.slice(i, i + len);
          if (s.includes(run) && !found.some((f) => f.includes(run))) found.push(run);
        }
      }
    }
  }
  return found;
}

/**
 * Analyse a password.
 * @param {string} pw
 * @param {{ userInputs?: string[] }} [opts] words that relate to the user (name, site), which should not appear
 */
export function analyzePassword(pw, opts = {}) {
  const findings = [];
  const length = [...pw].length;
  let bits = length * log2(poolSize(pw));

  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || COMMON.has(unleet(pw))) {
    bits = Math.min(bits, 10);
    findings.push({ level: "bad", message: "This is on the list of passwords attackers try first." });
  } else {
    for (const word of COMMON) {
      if (word.length >= 5 && unleet(pw).includes(word)) {
        bits -= word.length * 2.5;
        findings.push({ level: "warn", message: `Contains the common password "${word}". Swapping letters for symbols does not hide it.` });
        break;
      }
    }
  }

  const seqs = findSequences(pw);
  if (seqs.length) {
    bits -= seqs.reduce((n, s) => n + s.length * 2.5, 0);
    findings.push({ level: "warn", message: `Contains a predictable run: ${seqs.map((s) => `"${s}"`).join(", ")}.` });
  }

  const repeats = pw.match(/(.)\1{2,}/g) || [];
  if (repeats.length) {
    bits -= repeats.reduce((n, r) => n + (r.length - 1) * 3, 0);
    findings.push({ level: "warn", message: "Repeated characters add length but little strength." });
  }

  const years = pw.match(/(19|20)\d{2}/g) || [];
  if (years.length) {
    bits -= years.length * 6;
    findings.push({ level: "warn", message: `Years like ${years[0]} are easy to guess, especially birth years.` });
  }

  for (const input of opts.userInputs || []) {
    const w = input.trim().toLowerCase();
    if (w.length >= 3 && lower.includes(w)) {
      bits -= w.length * 3;
      findings.push({ level: "bad", message: `Contains "${input.trim()}", which relates to you or the site.` });
    }
  }

  if (/^[A-Z][a-z]+\d{1,4}[!.?]?$/.test(pw)) {
    bits -= 12;
    findings.push({ level: "warn", message: "Capital first, digits and a symbol at the end is the most common pattern of all." });
  }

  bits = Math.max(0, Math.round(bits * 10) / 10);
  const score = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  const guesses = Math.pow(2, bits) / 2;

  const policy = [
    { rule: "At least 8 characters (the minimum when MFA is on)", pass: length >= 8 },
    { rule: "At least 15 characters (recommended for password-only login)", pass: length >= 15 },
    { rule: "Not a known common or breached password", pass: !findings.some((f) => f.level === "bad" && f.message.includes("list")) },
    { rule: "Not built from your own details", pass: !findings.some((f) => f.message.includes("relates to you")) },
    { rule: "No more than 64 characters needed (long passphrases allowed)", pass: length <= 64 },
  ];

  if (!findings.length && score >= 3) findings.push({ level: "good", message: "No common patterns found. Store it in a password manager." });
  if (length && length < 12 && score < 3) findings.push({ level: "warn", message: "Length beats complexity: four random words are stronger than a short jumble." });

  return {
    length,
    entropyBits: bits,
    score,
    label: ["Very weak", "Weak", "Fair", "Strong", "Very strong"][score],
    crackTimes: {
      onlineThrottled: humanTime(guesses / (100 / 3600)),
      onlineFast: humanTime(guesses / 10),
      offlineSlowHash: humanTime(guesses / 1e4),
      offlineFastHash: humanTime(guesses / 1e10),
    },
    findings,
    policy,
  };
}

/** Turns seconds into a short, readable duration. */
export function humanTime(sec) {
  if (!isFinite(sec) || sec > 3.15e9 * 100) return "centuries";
  if (sec < 1) return "instantly";
  const units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
  for (const [name, size] of units) {
    if (sec >= size) {
      const n = Math.round(sec / size);
      return `${n} ${name}${n === 1 ? "" : "s"}`;
    }
  }
  return "instantly";
}

// 256 short, common words: each random pick adds exactly 8 bits.
export const WORDS = `able acid aged also area army away baby back ball band bank base bath bear beat bell belt best bird
blue boat body bold bone book boot born boss both bowl bulk burn bush busy cake calm camp card care cart case cash cast cell chat
chip city clay clip club coal coat code coin cold cook cool copy core corn cost crew crop dark data dawn deal deck deep desk dial
dish dock door dove draw drop drum duck dune dust duty each east easy echo edge epic even exit face fact fair fall farm fast fern
film fire fish five flag flat flow foam fold folk font food fork form fort fox free frog fuel full fund gate gear gift glad glow
goal gold golf good gown grid grin gulf hair half hall hand harp hawk heat herb hero hill hint hive hold hole home hook hope horn
host hour huge hymn icon idea inch iron isle item jade jazz jest join joke jump june jury keen kept kite knee knot lace lake lamp
land lane lava lawn leaf lens lift lily lime line link lion list loaf loft logo loom loop lord luck lump lung mail main mall malt
map mask mast maze meal mesh mild milk mill mint mist moat mode mole moon moss moth nail navy neat nest news nice node noon norm
nose note oak oath oboe odd oven owl pace pack page pail palm park path peak pear pine pink pipe plan plum poem pond pony pool port quiz`.split(/\s+/).slice(0, 256);

/** A random passphrase from WORDS using the platform CSPRNG. */
export function generatePassphrase(words = 5, sep = "-") {
  const buf = new Uint8Array(words);
  globalThis.crypto.getRandomValues(buf);
  return [...buf].map((b) => WORDS[b]).join(sep);
}
