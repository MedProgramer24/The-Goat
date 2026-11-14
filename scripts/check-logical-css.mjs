#!/usr/bin/env node
/**
 * Localisation guard (M1 criterion 16): forbid physical-direction styling so
 * layouts mirror correctly in right-to-left locales. Use logical equivalents:
 *   ml/mr -> ms/me, pl/pr -> ps/pe, left/right -> start/end,
 *   text-left/right -> text-start/end, border-l/r -> border-s/e, etc.
 *
 * In TS/JS files only string literals are scanned (that is where class names
 * live); comments are ignored. In CSS files, comments are stripped first.
 *
 * Usage: node scripts/check-logical-css.mjs [dir=src]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// Tailwind utilities (optionally with variant prefixes like `md:` and a leading `-`).
const TAILWIND_PHYSICAL =
  /(?<![\w-])(?:[\w-]+:)*-?(?:(?:m[lr]|p[lr]|scroll-m[lr]|scroll-p[lr]|left|right)-[\w./[\]%-]+|(?:border-[lr]|rounded-[lr]|rounded-(?:tl|tr|bl|br))(?:-[\w./[\]%-]+)?|text-(?:left|right)|float-(?:left|right)|clear-(?:left|right))(?![\w-])/g;

// Raw CSS properties and values.
const CSS_PHYSICAL =
  /\b(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)\b|(?<![\w-])(?:left|right)\s*:|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b|clear\s*:\s*(?:left|right)\b/g;

const CODE_EXTS = new Set([".ts", ".tsx", ".mjs", ".js"]);

/**
 * Extracts string-literal contents from JS/TS source, skipping comments.
 * Returns [{ text, line }] where line is 1-based (line of the opening quote).
 * Template-literal `${...}` expressions are treated as literal text, which is
 * conservative (may over-report) but never under-reports class names.
 */
export function extractStringLiterals(source) {
  const out = [];
  let i = 0;
  let line = 1;
  while (i < source.length) {
    const c = source[i];
    const next = source[i + 1];
    if (c === "\n") {
      line++;
      i++;
    } else if (c === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
    } else if (c === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") line++;
        i++;
      }
      i += 2;
    } else if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      const startLine = line;
      let text = "";
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") {
          text += source[i + 1] ?? "";
          i += 2;
          continue;
        }
        if (source[i] === "\n") line++;
        text += source[i];
        i++;
      }
      i++;
      out.push({ text, line: startLine });
    } else {
      i++;
    }
  }
  return out;
}

/** Returns [{ token, line }] for physical-direction styling found in a file's contents. */
export function findPhysicalDirection(source, ext) {
  if (ext === ".css") {
    const stripped = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
    return stripped
      .split(/\r?\n/)
      .flatMap((text, i) =>
        [...text.matchAll(CSS_PHYSICAL)].map((m) => ({ token: m[0], line: i + 1 })),
      );
  }
  if (CODE_EXTS.has(ext)) {
    return extractStringLiterals(source).flatMap(({ text, line }) =>
      [...text.matchAll(TAILWIND_PHYSICAL)].map((m) => ({ token: m[0], line })),
    );
  }
  return [];
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function main() {
  const root = process.argv[2] ?? "src";
  const problems = [];
  for (const file of walk(root)) {
    for (const { token, line } of findPhysicalDirection(
      readFileSync(file, "utf8"),
      extname(file),
    )) {
      problems.push(`${relative(process.cwd(), file)}:${line}  ${token}`);
    }
  }
  if (problems.length > 0) {
    console.error("Physical-direction styling found (use logical start/end equivalents):");
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`check-logical-css: no physical-direction styling in ${root}/`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
