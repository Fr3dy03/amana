// Copy the compiled contract Wasm into the web app's public folder so the Fund setup
// page can deploy it from the browser (in-app deployment, signed by the connected wallet).
//
//   npm run wasm:sync    (after `npm run contract:build`)
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { ROOT } from "./lib/common.mjs";

const src = join(
  ROOT,
  "contracts",
  "amana_fund",
  "target",
  "wasm32v1-none",
  "release",
  "amana_fund.wasm",
);
const dst = join(ROOT, "apps", "web", "public", "amana_fund.wasm");

if (!existsSync(src)) {
  console.error(`Wasm not found at ${src}. Run "npm run contract:build" first.`);
  process.exit(1);
}
mkdirSync(dirname(dst), { recursive: true });
copyFileSync(src, dst);
const bytes = readFileSync(dst);
const sha = createHash("sha256").update(bytes).digest("hex");
console.log(`copied amana_fund.wasm (${bytes.length} bytes, sha256 ${sha}) -> apps/web/public/`);
