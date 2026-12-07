// Local sanity checks for tasks.json and issues.json. Used by verify-local.sh.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { features, tasks } = JSON.parse(readFileSync(join(root, "tasks.json"), "utf8"));
const issues = JSON.parse(readFileSync(join(root, "issues.json"), "utf8"));
const ALLOWED = new Set(["good first issue", "difficulty:beginner", "difficulty:medium", "difficulty:hard", "ai", "web", "content", "design", "docs", "help wanted"]);
const errors = [];
const ids = new Set(), titles = new Set();
for (const t of tasks) {
  if (ids.has(t.id)) errors.push(`duplicate id ${t.id}`);
  if (titles.has(t.title)) errors.push(`duplicate title ${t.title}`);
  ids.add(t.id); titles.add(t.title);
  if (!["good-first-issue", "intermediate", "advanced"].includes(t.level)) errors.push(`${t.id}: bad level`);
  if (!["ai", "web", "content", "design"].includes(t.track)) errors.push(`${t.id}: bad track`);
  if (!features.some((f) => f.id === t.feature)) errors.push(`${t.id}: unknown feature ${t.feature}`);
  if (!["open", "done"].includes(t.status)) errors.push(`${t.id}: bad status`);
  if (!t.body.includes("**Acceptance criteria**")) errors.push(`${t.id}: body has no acceptance criteria`);
}
if (issues.length !== tasks.length) errors.push(`issues.json has ${issues.length} entries, tasks.json has ${tasks.length}; run npm run issues`);
for (const i of issues) for (const l of i.labels) if (!ALLOWED.has(l)) errors.push(`${i.title}: label "${l}" is not allowed`);
const count = (k) => tasks.reduce((m, t) => ((m[t[k]] = (m[t[k]] || 0) + 1), m), {});
console.log("tasks:", tasks.length, "levels:", count("level"), "tracks:", count("track"));
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("tasks.json and issues.json look good");
