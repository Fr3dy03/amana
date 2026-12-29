// AMANA — lightweight documentation check (no dependencies).
//
// Validates the Markdown files in the repository:
//   1. no empty or placeholder-only documents;
//   2. relative links and image paths resolve to existing files;
//   3. in-page anchors (#...) resolve to a heading in the target file;
//   4. external links are well-formed http(s) URLs (reachability is not checked);
//   5. Mermaid code fences are closed.
//
// Usage: node scripts/check-docs.mjs   (exits non-zero on any problem)
//        npm run docs:check

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "target",
  "dist",
  ".freebuff",
  "ux-evidence",
  "test_snapshots",
  "stellar-hacks-product-discovery",
  "stellar-hacks-customer-product-discovery",
  ".state",
]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (name.endsWith(".md")) out.push(full);
  }
  return out;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

function headingSlugs(markdown) {
  const counts = new Map();
  const slugs = new Set();
  for (const line of markdown.split(/\r?\n/)) {
    const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const base = slugify(m[2]);
    const n = counts.get(base) ?? 0;
    counts.set(base, n + 1);
    slugs.add(n === 0 ? base : `${base}-${n}`);
  }
  return slugs;
}

const errors = [];
const files = walk(ROOT);
const cache = new Map();

function read(file) {
  if (!cache.has(file)) cache.set(file, readFileSync(file, "utf8"));
  return cache.get(file);
}

for (const file of files) {
  const rel = relative(ROOT, file).split(sep).join("/");
  const text = read(file);

  // 1. not empty / no unexplained placeholders
  const withoutCode = text.replace(/```[\s\S]*?```/g, "").trim();
  if (withoutCode.length < 40) {
    errors.push(`${rel}: document is empty or too short`);
  }
  const ph = withoutCode.match(/\b(TODO|TBD|FIXME|PLACEHOLDER|Lorem ipsum)\b/i);
  if (ph && !/pending|placeholder text/i.test(withoutCode.slice(Math.max(0, ph.index - 80), ph.index + 80))) {
    errors.push(`${rel}: placeholder text "${ph[1]}"`);
  }

  // 5. closed code fences (including mermaid)
  const fenceCount = (text.match(/^```/gm) ?? []).length;
  if (fenceCount % 2 !== 0) errors.push(`${rel}: unclosed code fence`);
  for (const m of text.matchAll(/^```mermaid\s*\n([\s\S]*?)^```/gm)) {
    if (m[1].trim().length < 10) errors.push(`${rel}: empty mermaid block`);
  }

  // Link scan: inline [text](target), images ![alt](target), skipping code blocks.
  const body = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const targets = [];
  for (const m of body.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    targets.push(m[1]);
  }
  // Reference-style definitions: [id]: target
  for (const m of body.matchAll(/^\[[^\]]+\]:\s*(\S+)/gm)) targets.push(m[1]);

  for (let target of targets) {
    if (/^(https?:|mailto:)/i.test(target)) {
      try {
        new URL(target);
      } catch {
        errors.push(`${rel}: malformed URL ${target}`);
      }
      continue;
    }
    if (target.startsWith("data:")) continue;
    target = target.replace(/^<|>$/g, "");
    const [pathPart, anchor] = target.split("#");
    let targetFile;
    if (!pathPart) {
      targetFile = file;
    } else {
      const clean = decodeURIComponent(pathPart);
      targetFile = clean.startsWith("/")
        ? join(ROOT, clean.slice(1))
        : normalize(join(dirname(file), clean));
      if (!existsSync(targetFile)) {
        errors.push(`${rel}: missing link target ${target}`);
        continue;
      }
      if (statSync(targetFile).isDirectory()) continue;
    }
    if (anchor && targetFile.endsWith(".md") && existsSync(targetFile)) {
      const slugs = headingSlugs(read(targetFile));
      if (!slugs.has(anchor.toLowerCase())) {
        errors.push(`${rel}: missing anchor #${anchor} in ${relative(ROOT, targetFile).split(sep).join("/")}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`Documentation check failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Documentation check passed: ${files.length} Markdown files, all links, anchors, images and code fences valid.`);
