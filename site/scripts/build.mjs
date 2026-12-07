// Copies the static site plus the repo's shared library and task board into
// dist/, so the live site always runs the same code the tests cover.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(site, "..");
const dist = join(site, "dist");

rmSync(dist, { recursive: true, force: true });
cpSync(join(site, "public"), dist, { recursive: true });
cpSync(join(repo, "lib"), join(dist, "js/lib"), { recursive: true });
mkdirSync(join(dist, "data"), { recursive: true });
cpSync(join(repo, "tasks.json"), join(dist, "data/tasks.json"));
console.log("Built site/dist");
