#!/usr/bin/env node
/**
 * Proves the self-hosted fonts are unmodified: every file listed in
 * public/fonts/MANIFEST.json must exist with the recorded SHA-256, every
 * family's OFL.txt must be present and match, and no unlisted font file may
 * exist under public/fonts/.
 *
 * Usage: node scripts/verify-fonts.mjs
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const FONT_EXT = /\.(ttf|otf|woff2?)$/i;

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Returns a list of problems (empty means verified). */
export function verifyFonts(root = "public/fonts") {
  const problems = [];
  const manifest = JSON.parse(readFileSync(join(root, "MANIFEST.json"), "utf8"));
  const listed = new Set();
  for (const fam of manifest.families) {
    const lic = join(root, fam.licenceFile.path);
    if (!existsSync(lic)) problems.push(`${fam.family}: missing licence ${fam.licenceFile.path}`);
    else if (sha256(lic) !== fam.licenceFile.sha256)
      problems.push(`${fam.family}: licence file changed`);
    for (const f of fam.files) {
      const p = join(root, f.path);
      listed.add(f.path);
      if (!existsSync(p)) problems.push(`${f.path}: missing`);
      else if (sha256(p) !== f.sha256)
        problems.push(`${f.path}: SHA-256 differs from manifest (file modified?)`);
    }
  }
  for (const file of walk(root)) {
    const rel = relative(root, file).split(sep).join("/");
    if (FONT_EXT.test(rel) && !listed.has(rel)) problems.push(`${rel}: font file not in manifest`);
  }
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const problems = verifyFonts();
  if (problems.length) {
    console.error("Font verification failed:");
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log("verify-fonts: all font files match MANIFEST.json (unmodified)");
}
