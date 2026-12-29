// AMANA — EURC claim helpers for the Testnet demo fund.
//
// Circle's public Testnet faucet (https://faucet.circle.com) dispenses 20 EURC
// per address per 2 hours, manually (captcha). This script prepares a list of
// disposable claim addresses (XLM-funded, EURC trustline ready) and afterwards
// sweeps the claimed EURC to the admin wallet.
//
//   node scripts/eurc-claims.mjs generate 20   → create + fund + trustline 20 addresses
//   node scripts/eurc-claims.mjs list          → print addresses to paste into the faucet
//   node scripts/eurc-claims.mjs sweep         → move all EURC (and leftover XLM) to admin
//
// Secrets are stored ONLY in git-ignored scripts/.state/eurc-claims.json.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import {
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  ROOT,
  EURC_CODE,
  EURC_ISSUER,
  keypairFromCli,
  parseUsdc,
  explorerTx,
} from "./lib/common.mjs";

const EURC = new Asset(EURC_CODE, EURC_ISSUER);
const STATE_PATH = join(ROOT, "scripts", ".state", "eurc-claims.json");
const horizon = new Horizon.Server(HORIZON_URL);

function loadState() {
  if (!existsSync(STATE_PATH)) return [];
  return JSON.parse(readFileSync(STATE_PATH, "utf8"));
}
function saveState(list) {
  mkdirSync(join(ROOT, "scripts", ".state"), { recursive: true });
  writeFileSync(STATE_PATH, `${JSON.stringify(list, null, 2)}\n`);
}

async function fundWithFriendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
  if (!res.ok && res.status !== 400) throw new Error(`friendbot HTTP ${res.status}`);
  await res.text();
}

async function ensureTrustline(kp, asset) {
  const acct = await horizon.loadAccount(kp.publicKey());
  if (acct.balances.some((b) => b.asset_code === asset.code && b.asset_issuer === asset.issuer)) {
    return null;
  }
  const tx = new TransactionBuilder(acct, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(Operation.changeTrust({ asset }))
    .setTimeout(120)
    .build();
  tx.sign(kp);
  const res = await horizon.submitTransaction(tx);
  return res.hash;
}

async function generate(count) {
  const state = loadState();
  const start = state.length;
  for (let i = 0; i < count; i += 1) {
    const kp = Keypair.random();
    await fundWithFriendbot(kp.publicKey());
    // brief settle so friendbot's account creation is visible to Horizon
    await new Promise((r) => setTimeout(r, 1500));
    const tl = await ensureTrustline(kp, EURC);
    state.push({
      index: start + i + 1,
      public: kp.publicKey(),
      secret: kp.secret(),
      trustlineTx: tl,
      claimed: false,
    });
    saveState(state);
    console.log(`[${start + i + 1}] ${kp.publicKey()} funded, EURC trustline ${tl ? "set" : "already present"}`);
  }
  console.log(`\n${state.length} claim addresses ready. Next: node scripts/eurc-claims.mjs list`);
}

function list() {
  const state = loadState();
  for (const s of state) console.log(s.public);
}

async function sweep() {
  const admin = keypairFromCli("amana-admin");
  // Admin needs an EURC trustline to receive the swept EURC.
  const adminTl = await ensureTrustline(admin, EURC);
  if (adminTl) console.log(`admin EURC trustline: ${adminTl}`);

  const state = loadState();
  let swept = 0n;
  for (const s of state) {
    if (s.swept) continue;
    const kp = Keypair.fromSecret(s.secret);
    let acct;
    try {
      acct = await horizon.loadAccount(kp.publicKey());
    } catch {
      continue; // not created
    }
    const line = acct.balances.find(
      (b) => b.asset_code === EURC_CODE && b.asset_issuer === EURC_ISSUER,
    );
    const bal = line ? parseUsdc(line.balance) : 0n;
    if (bal > 0n) {
      const tx = new TransactionBuilder(acct, {
        fee: BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          Operation.payment({
            destination: admin.publicKey(),
            asset: EURC,
            amount: line.balance,
          }),
        )
        .setTimeout(120)
        .build();
      tx.sign(kp);
      const res = await horizon.submitTransaction(tx);
      s.claimed = true;
      s.swept = true;
      s.sweepTx = res.hash;
      swept += bal;
      console.log(`swept ${line.balance} EURC from ${s.public.slice(0, 8)}… tx ${explorerTx(res.hash)}`);
    }
    // Merge leftover XLM back to admin (keeps the account clean).
    try {
      const acct2 = await horizon.loadAccount(kp.publicKey());
      const tx2 = new TransactionBuilder(acct2, {
        fee: BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(Operation.accountMerge({ destination: admin.publicKey() }))
        .setTimeout(120)
        .build();
      tx2.sign(kp);
      await horizon.submitTransaction(tx2);
      s.merged = true;
    } catch (err) {
      console.log(`(xlm merge skipped for ${s.public.slice(0, 8)}…: ${err.message})`);
    }
    saveState(state);
  }
  console.log(`\nSweep complete. Total EURC swept: ${Number(swept) / 1e7}`);
}

const cmd = process.argv[2];
const arg = process.argv[3];

if (cmd === "generate") {
  generate(parseInt(arg ?? "20", 10)).catch((e) => {
    console.error("generate failed:", e.message ?? e);
    process.exit(1);
  });
} else if (cmd === "list") {
  list();
} else if (cmd === "sweep") {
  sweep().catch((e) => {
    console.error("sweep failed:", e.message ?? e);
    process.exit(1);
  });
} else {
  console.log("usage: node scripts/eurc-claims.mjs generate <n> | list | sweep");
}
