import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("dist", { recursive: true });
for (const file of ["checker.mjs", "hook.mjs", "check.mjs"]) {
  fs.copyFileSync(path.join("src", file), path.join("dist", file));
}
console.log("[build] copied src/{checker,hook,check}.mjs -> dist/");
