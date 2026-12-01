import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, it } from "node:test";
import { evaluateWorkspace } from "../src/hook.mjs";

function git(cwd, args) {
  return execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

describe("material-guard PreInvocation hook", () => {
  it("reports M3 violations from git diff HEAD and stays silent on clean CSS", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "material-guard-test-"));
    try {
      git(tmp, ["init", "-b", "main"]);
      git(tmp, ["config", "user.name", "Test"]);
      git(tmp, ["config", "user.email", "test@example.com"]);

      const cssPath = path.join(tmp, "app.css");
      fs.writeFileSync(cssPath, ".card { padding: 16px; border-radius: 12px; }\n", "utf8");
      git(tmp, ["add", "."]);
      git(tmp, ["commit", "-m", "init"]);

      // Clean working tree -> null
      assert.equal(evaluateWorkspace(tmp), null);

      // Add off-grid padding and off-scale radius -> notice
      fs.appendFileSync(cssPath, ".box { padding: 13px; border-radius: 7px; }\n", "utf8");
      const notice = evaluateWorkspace(tmp);
      assert.ok(notice, "Expected M3 notice for off-grid diff");
      assert.match(notice, /material-guard:/);
      assert.match(notice, /13px/);
      assert.match(notice, /7px/);
      assert.match(notice, /\/material/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
