// Builds issues.json (GitHub issue payloads) from tasks.json, so the board and
// the issue tracker never drift apart. Run: npm run issues
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { features, tasks } = JSON.parse(readFileSync(join(root, "tasks.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const site = pkg.homepage;

const LEVEL = {
  "good-first-issue": ["good first issue", "difficulty:beginner"],
  intermediate: ["difficulty:medium"],
  advanced: ["difficulty:hard", "help wanted"],
};

const issues = tasks.map((t) => {
  const feature = features.find((f) => f.id === t.feature);
  const labels = [...LEVEL[t.level], t.track];
  if (t.track === "content") labels.push("docs");
  return {
    title: `[${t.id}] ${t.title}`,
    body: `${t.body}\n\n---\n**Feature:** ${feature.name} (\`${feature.module}\`)\n**Task board:** ${site}/#tasks\n\nComment here to claim it, then mark it done in \`tasks.json\` in the same PR.`,
    labels,
  };
});

writeFileSync(join(root, "issues.json"), JSON.stringify(issues, null, 2) + "\n");
console.log(`Wrote ${issues.length} issues to issues.json`);
