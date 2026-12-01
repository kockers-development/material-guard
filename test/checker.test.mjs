import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkMaterialContent, isUiFile } from "../src/checker.mjs";

describe("material-guard checker", () => {
  it("recognizes supported UI file extensions", () => {
    assert.equal(isUiFile("src/styles.css"), true);
    assert.equal(isUiFile("src/App.tsx"), true);
    assert.equal(isUiFile("ui/index.html"), true);
    assert.equal(isUiFile("src/Button.vue"), true);
    assert.equal(isUiFile("README.md"), false);
    assert.equal(isUiFile("server.mjs"), false);
  });

  it("passes valid 4dp/8dp spacing and M3 border-radius tokens", () => {
    const css = `
      .card {
        padding: 16px 24px;
        margin-bottom: 12px;
        gap: 8px;
        border-radius: 12px;
      }
      .pill {
        padding: 0 24px;
        border-radius: 9999px;
      }
      .icon-nudge {
        margin-left: 2px;
      }
    `;
    assert.deepEqual(checkMaterialContent(css), []);
  });

  it("flags spacing values that are not multiples of 4px", () => {
    const css = `
      .bad {
        padding: 10px 15px;
        gap: 7px;
        margin-top: 18px;
      }
    `;
    const issues = checkMaterialContent(css);
    assert.equal(issues.length, 4);
    assert.ok(issues.every((i) => i.rule === "spacing-grid"));
    assert.ok(issues.some((i) => i.value === "10px"));
    assert.ok(issues.some((i) => i.value === "15px"));
    assert.ok(issues.some((i) => i.value === "7px"));
    assert.ok(issues.some((i) => i.value === "18px"));
  });

  it("flags arbitrary off-scale border-radius values", () => {
    const css = `
      .card {
        border-radius: 10px;
      }
      .chip {
        border-top-left-radius: 6px;
      }
    `;
    const issues = checkMaterialContent(css);
    assert.equal(issues.length, 2);
    assert.ok(issues.every((i) => i.rule === "shape-scale"));
  });

  it("flags one-sided border-left/border-right combined with border-radius", () => {
    const css = `
      .session-card {
        border-radius: 12px;
        border-left: 3px solid #4f94ff;
      }
    `;
    const issues = checkMaterialContent(css);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].rule, "no-side-border-radius");
  });

  it("supports inline JS/TSX style objects and ignores comments", () => {
    const tsx = `
      // padding: 13px;
      const style = { padding: "14px", borderRadius: "10px" };
    `;
    const issues = checkMaterialContent(tsx);
    assert.equal(issues.length, 2);
    assert.equal(issues[0].rule, "spacing-grid");
    assert.equal(issues[1].rule, "shape-scale");
  });
});
