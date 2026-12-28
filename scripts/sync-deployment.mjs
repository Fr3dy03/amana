// Copy public deployment info into the web app config (rerun after redeploying).
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/common.mjs";

const files = ["deployment.json", "demo-run.json"];
for (const f of files) {
  const src = join(ROOT, "deployments", "testnet", f);
  const dst = join(ROOT, "apps", "web", "src", "config", f);
  if (existsSync(src)) {
    copyFileSync(src, dst);
    console.log(`copied ${f} -> apps/web/src/config/`);
  } else {
    console.log(`skip ${f} (not found in deployments/testnet)`);
  }
}
