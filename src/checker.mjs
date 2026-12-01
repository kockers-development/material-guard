import path from "node:path";

const UI_EXTENSIONS = new Set([
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".html",
  ".htm",
  ".tsx",
  ".jsx",
  ".vue",
  ".svelte",
]);

const M3_RADII = new Set([0, 4, 8, 12, 16, 20, 24, 28, 32, 9999]);

const SPACING_PROP_RE =
  /\b(padding(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?|margin(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?|(?:row-|column-)?gap)\s*:(?!\s*["'`])\s*([^;},\n]+)/gi;

const JS_SPACING_PROP_RE =
  /\b(padding(?:Top|Right|Bottom|Left|Inline|Block)?|margin(?:Top|Right|Bottom|Left|Inline|Block)?|(?:row|column)?[Gg]ap)\s*:\s*["'`]([^"'`]+)["'`]/g;

const RADIUS_PROP_RE =
  /\b(border(?:-(?:top|bottom)-(?:left|right))?-radius)\s*:(?!\s*["'`])\s*([^;},\n]+)/gi;

const JS_RADIUS_PROP_RE =
  /\b(border(?:TopLeft|TopRight|BottomLeft|BottomRight)?Radius)\s*:\s*["'`]([^"'`]+)["'`]/g;

const SIDE_BORDER_RE =
  /\b(border-(?:left|right))\s*:(?!\s*["'`])\s*([1-9]\d*(?:\.\d+)?px\s+solid\b[^;},\n]*)/gi;

const JS_SIDE_BORDER_RE =
  /\b(border(?:Left|Right))\s*:\s*["'`]([1-9]\d*(?:\.\d+)?px\s+solid\b[^"'`]*)["'`]/g;

const PX_TOKEN_RE = /(-?\d+(?:\.\d+)?)px\b/gi;

export function isUiFile(filePath) {
  if (!filePath) return false;
  const ext = path.extname(filePath).toLowerCase();
  return UI_EXTENSIONS.has(ext);
}

function nearestGrid(val) {
  const abs = Math.abs(val);
  const rounded = Math.round(abs / 4) * 4;
  return val < 0 ? -rounded : rounded;
}

function nearestM3Radius(val) {
  const choices = [0, 4, 8, 12, 16, 20, 24, 28, 32];
  let best = choices[0];
  let bestDiff = Math.abs(val - best);
  for (const c of choices) {
    const diff = Math.abs(val - c);
    if (diff < bestDiff) {
      best = c;
      bestDiff = diff;
    }
  }
  return best;
}

function stripComments(line) {
  return line.replace(/\/\*.*?\*\//g, "").replace(/\/\/.*$/, "");
}

function checkSpacingValues(prop, rawValue, lineNum, issues) {
  if (/calc\(|clamp\(|var\(/i.test(rawValue)) return;
  let match;
  PX_TOKEN_RE.lastIndex = 0;
  while ((match = PX_TOKEN_RE.exec(rawValue)) !== null) {
    const num = Number(match[1]);
    if (!Number.isFinite(num)) continue;
    const abs = Math.abs(num);
    // Allow 0px and 1px/2px optical/hairline compensation
    if (abs <= 2) continue;
    if (abs % 4 !== 0) {
      issues.push({
        rule: "spacing-grid",
        line: lineNum,
        property: prop,
        value: `${match[1]}px`,
        message: `${prop}: ${match[1]}px не кратно сетке 4dp/8dp (используй ${nearestGrid(num)}px)`,
      });
    }
  }
}

function checkRadiusValues(prop, rawValue, lineNum, issues) {
  if (/calc\(|clamp\(|var\(/i.test(rawValue)) return;
  let match;
  PX_TOKEN_RE.lastIndex = 0;
  while ((match = PX_TOKEN_RE.exec(rawValue)) !== null) {
    const num = Number(match[1]);
    if (!Number.isFinite(num) || num < 0) continue;
    if (num >= 999) continue; // pill / full radius (e.g. 999px, 9999px)
    if (!M3_RADII.has(num)) {
      issues.push({
        rule: "shape-scale",
        line: lineNum,
        property: prop,
        value: `${match[1]}px`,
        message: `${prop}: ${match[1]}px вне шкалы скруглений M3 (ближайший токен: ${nearestM3Radius(num)}px)`,
      });
    }
  }
}

/**
 * Check a block of added or full UI code lines against Google Material Design 3 rules.
 * @param {string} content
 * @returns {Array<{rule: string, line: number, property: string, value: string, message: string}>}
 */
export function checkMaterialContent(content) {
  const issues = [];
  const lines = String(content || "").split(/\r?\n/);
  const hasRoundedRadius = /\bborder(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*(?!0(?:px)?\b)|borderRadius\s*:/i.test(
    content,
  );

  for (let i = 0; i < lines.length; i += 1) {
    const clean = stripComments(lines[i]);
    if (!clean.trim()) continue;
    const lineNum = i + 1;

    // 1. Spacing grid (4dp/8dp) in CSS and JS inline styles
    for (const re of [SPACING_PROP_RE, JS_SPACING_PROP_RE]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(clean)) !== null) {
        checkSpacingValues(m[1], m[2], lineNum, issues);
      }
    }

    // 2. Shape scale (M3 border-radius tokens)
    for (const re of [RADIUS_PROP_RE, JS_RADIUS_PROP_RE]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(clean)) !== null) {
        checkRadiusValues(m[1], m[2], lineNum, issues);
      }
    }

    // 3. One-sided colored border on rounded elements
    if (hasRoundedRadius) {
      for (const re of [SIDE_BORDER_RE, JS_SIDE_BORDER_RE]) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(clean)) !== null) {
          issues.push({
            rule: "no-side-border-radius",
            line: lineNum,
            property: m[1],
            value: m[2].trim(),
            message: `${m[1]} рядом с border-radius нарушает M3 (используй тональные поверхности и внутренний индикатор вместо боковой рамки)`,
          });
        }
      }
    }
  }

  return issues;
}
