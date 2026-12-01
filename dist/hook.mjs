import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { checkMaterialContent, isUiFile } from "./checker.mjs";

function parseDiffAddedByFile(diffText, root) {
  const files = new Map();
  let currentFile = null;
  let addedLines = [];

  const flush = () => {
    if (currentFile && addedLines.length > 0) {
      files.set(currentFile, addedLines.join("\n"));
    }
    addedLines = [];
  };

  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith("diff --git ")) {
      flush();
      currentFile = null;
    } else if (line.startsWith("+++ ")) {
      const rel = line.slice(4).replace(/^b\//, "").trim();
      if (rel === "/dev/null") {
        currentFile = null;
      } else {
        const full = path.join(root, rel);
        currentFile = isUiFile(full) ? full : null;
      }
    } else if (line.startsWith("--- ") || line.startsWith("@@ ")) {
      continue;
    } else if (currentFile && line.startsWith("+")) {
      addedLines.push(line.slice(1));
    }
  }
  flush();
  return files;
}

function getGitAddedUiLines(cwd) {
  try {
    const root = execFileSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      timeout: 3000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    const diff = execFileSync(
      "git",
      ["-C", root, "diff", "HEAD", "-U0", "--no-color", "--no-ext-diff"],
      {
        encoding: "utf8",
        timeout: 4000,
        maxBuffer: 8 << 20,
        stdio: ["ignore", "pipe", "ignore"],
      },
    );

    return parseDiffAddedByFile(diff, root);
  } catch {
    return new Map();
  }
}

export function evaluateWorkspace(cwd) {
  if (!cwd) return null;
  const addedByFile = getGitAddedUiLines(cwd);
  if (addedByFile.size === 0) return null;

  const findings = [];
  for (const [filePath, addedContent] of addedByFile.entries()) {
    const fileIssues = checkMaterialContent(addedContent);
    for (const issue of fileIssues) {
      findings.push(`${path.basename(filePath)}: ${issue.message}`);
    }
  }

  if (findings.length === 0) return null;

  const touchedFiles = [...addedByFile.keys()].map((f) => path.basename(f));
  const lines = [
    `material-guard: найдено ${findings.length} нарушений Google Material Design 3 в git diff (${touchedFiles.slice(0, 4).join(", ")}${touchedFiles.length > 4 ? "…" : ""}).`,
    ...findings.slice(0, 8).map((item) => `- ${item}`),
    "Исправь значения по скиллу /material (сетка 4/8dp, шкала скруглений M3, тональные поверхности и зоны нажатия >= 48dp).",
  ];
  return lines.join("\n");
}

function readStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

function main() {
  const payload = readStdin();
  const cwd =
    payload.cwd ||
    payload.workspacePath ||
    (Array.isArray(payload.workspacePaths) ? payload.workspacePaths[0] : "") ||
    process.cwd();

  const notice = evaluateWorkspace(cwd);
  if (!notice) {
    process.stdout.write("{}");
    return;
  }

  process.stdout.write(
    JSON.stringify({
      injectSteps: [{ systemMessage: { systemMessage: notice } }],
    }),
  );
}

if (process.argv[2] === "pre-invocation") {
  main();
}
