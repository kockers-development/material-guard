#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { checkMaterialContent, isUiFile } from "./checker.mjs";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Использование: node check.mjs <файл1> [файл2 ...]");
  process.exit(2);
}

let totalIssues = 0;

for (const rawPath of args) {
  const fullPath = path.resolve(rawPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Файл не найден: ${rawPath}`);
    process.exitCode = 1;
    continue;
  }
  if (!isUiFile(fullPath)) {
    continue;
  }
  const content = fs.readFileSync(fullPath, "utf8");
  const issues = checkMaterialContent(content);
  for (const issue of issues) {
    totalIssues += 1;
    console.log(`${rawPath}:${issue.line} [${issue.rule}] ${issue.message}`);
  }
}

if (totalIssues > 0) {
  console.error(`\nНайдено нарушений Material Design 3: ${totalIssues}`);
  process.exit(1);
} else {
  console.log("Нарушений Material Design 3 не найдено.");
}
