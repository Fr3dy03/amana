// AMANA — prepare the multi-asset demo fund on Stellar Testnet.
//
//   1. Ensure USDC + EURC trustlines for admin, signatories and recipient.
//   2. Move any EURC held by the faucet claim addresses to the admin wallet.
//   3. Convert friendbot XLM -> official Testnet USDC via a classic SDEX
//      path payment (strict send) when the admin lacks USDC.
//   4. When EURC is not available from the faucet, buy a small EURC amount
//      with USDC on the SDEX (path payment, strict send).
//   5. Deposit 600 USDC and 10 EURC into the fund contract.
//
// Usage: node scripts/setup-demo.mjs
// Appends public tx hashes to deployments/testnet/deployment.json.

import { Horizon, TransactionBuilder, Operation, Asset, BASE_FEE, Memo } from "@stellar/stellar-sdk";
import {
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  USDC_CODE,
  USDC_ISSUER,
  USDC_SAC,
  EURC_CODE,
  EURC_ISSUER,
  EURC_SAC,
  ONE_USDC,
  ONE_EURC,
  keypairFromCli,
  readDeployment,
  writeDeployment,
  makeClient,
  unwrapResult,
  sentHash,
  formatUnits,
  parseUnits,
  explorerTx,
} from "./lib/common.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/common.mjs";
import { Keypair } from "@stellar/stellar-sdk";

const USDC = new Asset(USDC_CODE, USDC_ISSUER);
const EURC = new Asset(EURC_CODE, EURC_ISSUER);
const TARGET_USDC_DEPOSIT = 600n * ONE_USDC;
// EURC on Testnet comes from Circle's faucet: 20 EURC per claim, swept from a
// disposable claim address to the admin. Deposit 10 of it into the fund.
const TARGET_EURC_DEPOSIT = 10n * ONE_EURC; // 10 EURC
const EURC_SWAP_USDC = "50"; // USDC spent on the SDEX to obtain ~0.46 EURC
const TIMEOUT = 120;

const log = (step, msg) => console.log(`[${step}] ${msg}`);

function balanceOf(account, code, issuer) {
  const line = account.balances.find(
    (b) => b.asset_type !== "native" && b.asset_code === code && b.asset_issuer === issuer,
  );
  return line ? parseUnits(line.balance, 7) : 0n;
}

async function ensureTrustline(horizon, kp, asset) {
  const acct = await horizon.loadAccount(kp.publicKey());
  if (acct.balances.some((b) => b.asset_code === asset.code)) return null;
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.changeTrust({ asset }))
    .setTimeout(TIMEOUT)
    .build();
  tx.sign(kp);
  const res = await horizon.submitTransaction(tx);
  return res.hash;
}

/** Move any claimed EURC from the disposable faucet addresses to the admin. */
async function sweepEurcClaims(horizon, admin) {
  const statePath = join(ROOT, "scripts", ".state", "eurc-claims.json");
  if (!existsSync(statePath)) return [];
  const state = JSON.parse(readFileSync(statePath, "utf8"));
  const swept = [];
  let dirty = false;
  for (const s of state) {
    if (s.swept) continue;
    let acct;
    try {
      acct = await horizon.loadAccount(s.public);
    } catch {
      continue;
    }
    const line = acct.balances.find(
      (b) => b.asset_code === EURC_CODE && b.asset_issuer === EURC_ISSUER,
    );
    const bal = line ? parseUnits(line.balance, 7) : 0n;
    if (bal <= 0n) continue;
    const tx = new TransactionBuilder(acct, {
      fee: BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        Operation.payment({ destination: admin.publicKey(), asset: EURC, amount: line.balance }),
      )
      .setTimeout(TIMEOUT)
      .build();
    const kp = Keypair.fromSecret(s.secret);
    tx.sign(kp);
    const res = await horizon.submitTransaction(tx);
    s.swept = true;
    s.sweepTx = res.hash;
    swept.push({ index: s.index, public: s.public, amount: line.balance, txHash: res.hash });
    dirty = true;
    log("eurc", `Swept ${line.balance} EURC from claim #${s.index} — ${explorerTx(res.hash)}`);
    // Merge leftover XLM back to admin so claim accounts stay clean.
    try {
      const acct2 = await horizon.loadAccount(kp.publicKey());
      const tx2 = new TransactionBuilder(acct2, {
        fee: BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(Operation.accountMerge({ destination: admin.publicKey() }))
        .setTimeout(TIMEOUT)
        .build();
      tx2.sign(kp);
      await horizon.submitTransaction(tx2);
      s.merged = true;
    } catch (err) {
      log("eurc", `(xlm merge skipped for claim #${s.index}: ${err.message})`);
    }
    writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
  }
  if (dirty) writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
  return swept;
}

async function quoteStrictSend(xlmAmount) {
  const url =
    `${HORIZON_URL}/paths/strict-send?source_asset_type=native` +
    `&source_amount=${encodeURIComponent(xlmAmount)}` +
    `&destination_assets=${encodeURIComponent(`${USDC_CODE}:${USDC_ISSUER}`)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`path quote failed: HTTP ${res.status}`);
  const json = await res.json();
  const best = json?._embedded?.records?.[0];
  if (!best) throw new Error("No XLM->USDC path found on Testnet SDEX");
  return best.destination_amount;
}

async function swapUsdcForEurc(horizon, kp, usdcAmount) {
  const url =
    `${HORIZON_URL}/paths/strict-send?source_asset_type=credit_alphanum4` +
    `&source_asset_code=${USDC_CODE}&source_asset_issuer=${USDC_ISSUER}` +
    `&source_amount=${encodeURIComponent(usdcAmount)}` +
    `&destination_assets=${encodeURIComponent(`${EURC_CODE}:${EURC_ISSUER}`)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`EURC path quote failed: HTTP ${res.status}`);
  const json = await res.json();
  const best = json?._embedded?.records?.[0];
  if (!best) throw new Error("No USDC->EURC path found on Testnet SDEX");
  const quoted = best.destination_amount;
  const destMin = formatUnits((parseUnits(quoted, 7) * 97n) / 100n, 7);
  log("eurc-swap", `Quote: ${usdcAmount} USDC -> ~${quoted} EURC (destMin ${destMin})`);
  const acct = await horizon.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(
      Operation.pathPaymentStrictSend({
        sendAsset: USDC,
        sendAmount: usdcAmount,
        destination: kp.publicKey(),
        destAsset: EURC,
        destMin,
        path: [],
      }),
    )
    .addMemo(Memo.text("AMANA demo EURC"))
    .setTimeout(TIMEOUT)
    .build();
  tx.sign(kp);
  const sent = await horizon.submitTransaction(tx);
  const after = balanceOf(await horizon.loadAccount(kp.publicKey()), EURC_CODE, EURC_ISSUER);
  log("eurc-swap", `Swapped ${usdcAmount} USDC for EURC in tx ${sent.hash}`);
  log("eurc-swap", explorerTx(sent.hash));
  return { txHash: sent.hash, quoted, balanceAfter: formatUnits(after, 7) };
}

async function swapXlmForUsdc(horizon, kp, xlmAmount) {
  const quoted = await quoteStrictSend(xlmAmount);
  const destMin = formatUnits((parseUnits(quoted, 7) * 97n) / 100n, 7);
  log("swap", `Quote: ${xlmAmount} XLM -> ~${quoted} USDC (destMin ${destMin})`);
  const acct = await horizon.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(
      Operation.pathPaymentStrictSend({
        sendAsset: Asset.native(),
        sendAmount: xlmAmount,
        destination: kp.publicKey(),
        destAsset: USDC,
        destMin,
        path: [],
      }),
    )
    .addMemo(Memo.text("AMANA demo USDC"))
    .setTimeout(TIMEOUT)
    .build();
  tx.sign(kp);
  const res = await horizon.submitTransaction(tx);
  log("swap", `Swapped via SDEX in tx ${res.hash}`);
  log("swap", explorerTx(res.hash));
  return res.hash;
}

async function main() {
  const deployment = readDeployment();
  const contractId = deployment.contractId;
  const admin = keypairFromCli("amana-admin");
  const s1 = keypairFromCli("amana-s1");
  const s2 = keypairFromCli("amana-s2");
  const s3 = keypairFromCli("amana-s3");
  const recipient = keypairFromCli("amana-recipient");
  const horizon = new Horizon.Server(HORIZON_URL);
  const client = makeClient(contractId, admin);

  const demo = deployment.demo ?? {
    trustlines: { admin: {}, recipient: {}, signatories: {} },
    deposits: {},
  };

  // 1) Trustlines for every demo account, both assets.
  log("trust", "Ensuring USDC + EURC trustlines for admin, signatories and recipient...");
  const accounts = { admin, recipient, signatory1: s1, signatory2: s2, signatory3: s3 };
  for (const [role, kp] of Object.entries(accounts)) {
    for (const [code, asset] of [
      ["USDC", USDC],
      ["EURC", EURC],
    ]) {
      const hash = await ensureTrustline(horizon, kp, asset);
      if (hash) {
        log("trust", `${role} ${code} trustline tx ${hash}`);
        if (role === "admin" || role === "recipient") {
          demo.trustlines[role][code] = hash;
        } else {
          demo.trustlines.signatories[`${role}-${code}`] = hash;
        }
      }
    }
  }

  // 2) EURC: sweep any faucet claims to the admin.
  let adminEurc = balanceOf(await horizon.loadAccount(admin.publicKey()), EURC_CODE, EURC_ISSUER);
  if (adminEurc < TARGET_EURC_DEPOSIT) {
    const swept = await sweepEurcClaims(horizon, admin);
    if (swept.length > 0) demo.eurcSweeps = swept;
    adminEurc = balanceOf(await horizon.loadAccount(admin.publicKey()), EURC_CODE, EURC_ISSUER);
  }
  log("eurc", `Admin EURC balance: ${formatUnits(adminEurc, 7)}`);

  // 2b) EURC fallback: if neither the faucet sweep nor a previous deposit has
  // produced enough EURC, buy a small amount with the admin's USDC on the SDEX.
  if (adminEurc < TARGET_EURC_DEPOSIT && !demo.deposits.EURC && !demo.eurcSwap) {
    const swap = await swapUsdcForEurc(horizon, admin, EURC_SWAP_USDC);
    demo.eurcSwap = {
      usdcSpent: EURC_SWAP_USDC,
      eurcQuoted: swap.quoted,
      txHash: swap.txHash,
      adminEurcAfter: swap.balanceAfter,
    };
    adminEurc = balanceOf(await horizon.loadAccount(admin.publicKey()), EURC_CODE, EURC_ISSUER);
    log("eurc", `Admin EURC balance after swap: ${formatUnits(adminEurc, 7)}`);
  }

  // 3) USDC: deposit 600, swapping XLM on the SDEX only when the admin is short.
  let statsUsdc = unwrapResult(await client.get_asset_stats({ asset: USDC_SAC }));
  log("usdc", `Fund USDC balance now: ${formatUnits(statsUsdc.token_balance, 7)}`);
  const usdcDeposited = demo.deposits.USDC?.amount ?? "0";
  if (statsUsdc.token_balance < TARGET_USDC_DEPOSIT && usdcDeposited === "0") {
    let adminUsdc = balanceOf(await horizon.loadAccount(admin.publicKey()), USDC_CODE, USDC_ISSUER);
    log("usdc", `Admin USDC balance: ${formatUnits(adminUsdc, 7)}`);
    let guard = 0;
    while (adminUsdc < TARGET_USDC_DEPOSIT && guard < 4) {
      const shortfall = Number(formatUnits(TARGET_USDC_DEPOSIT - adminUsdc, 7));
      // ~1.55 USDC per XLM on the testnet book; buy a little extra.
      const xlm = Math.min(2000, Math.ceil((shortfall * 1.08) / 1.5));
      const hash = await swapXlmForUsdc(horizon, admin, String(xlm));
      demo.swapTxHash = hash;
      demo.swapXlmSpent = String(xlm);
      adminUsdc = balanceOf(await horizon.loadAccount(admin.publicKey()), USDC_CODE, USDC_ISSUER);
      log("usdc", `Admin USDC balance after swap: ${formatUnits(adminUsdc, 7)}`);
      guard += 1;
    }
    if (adminUsdc < TARGET_USDC_DEPOSIT) throw new Error("Admin USDC still below 600 after swap");

    log("deposit", "Depositing 600 USDC into the fund contract...");
    const depTx = await client.deposit({
      asset: USDC_SAC,
      from: admin.publicKey(),
      amount: TARGET_USDC_DEPOSIT,
    });
    const sent = await depTx.signAndSend();
    demo.deposits.USDC = {
      amount: "600",
      asset: USDC_SAC,
      txHash: sentHash(sent),
      totalDeposited: formatUnits(sent.result.unwrap(), 7),
    };
    log("deposit", `USDC deposit confirmed in tx ${demo.deposits.USDC.txHash}`);
    log("deposit", explorerTx(demo.deposits.USDC.txHash));
  } else {
    log("usdc", "USDC deposit already recorded — skipping.");
  }

  // 4) EURC deposit (10 EURC, from the faucet sweep; SDEX swap is only fallback).
  const statsEurc = unwrapResult(await client.get_asset_stats({ asset: EURC_SAC }));
  log("eurc", `Fund EURC balance now: ${formatUnits(statsEurc.token_balance, 7)}`);
  if (statsEurc.token_balance < TARGET_EURC_DEPOSIT && !demo.deposits.EURC) {
    if (adminEurc >= TARGET_EURC_DEPOSIT) {
      log("deposit", `Depositing ${formatUnits(TARGET_EURC_DEPOSIT, 7)} EURC into the fund contract...`);
      const depTx = await client.deposit({
        asset: EURC_SAC,
        from: admin.publicKey(),
        amount: TARGET_EURC_DEPOSIT,
      });
      const sent = await depTx.signAndSend();
      demo.deposits.EURC = {
        amount: formatUnits(TARGET_EURC_DEPOSIT, 7),
        asset: EURC_SAC,
        txHash: sentHash(sent),
        totalDeposited: formatUnits(sent.result.unwrap(), 7),
      };
      log("deposit", `EURC deposit confirmed in tx ${demo.deposits.EURC.txHash}`);
      log("deposit", explorerTx(demo.deposits.EURC.txHash));
    } else {
      log(
        "eurc",
        `BLOCKED: admin has ${formatUnits(adminEurc, 7)} EURC (< ${formatUnits(TARGET_EURC_DEPOSIT, 7)} EURC needed for the deposit).`, 
      );
    }
  }

  const usdcAfter = unwrapResult(await client.get_asset_stats({ asset: USDC_SAC }));
  const eurcAfter = unwrapResult(await client.get_asset_stats({ asset: EURC_SAC }));
  log(
    "fund",
    `USDC: ${formatUnits(usdcAfter.token_balance, 7)} (reserved ${formatUnits(usdcAfter.reserved, 7)}, available ${formatUnits(usdcAfter.available, 7)})`,
  );
  log(
    "fund",
    `EURC: ${formatUnits(eurcAfter.token_balance, 7)} (reserved ${formatUnits(eurcAfter.reserved, 7)}, available ${formatUnits(eurcAfter.available, 7)})`,
  );
  if (usdcAfter.total_deposited < TARGET_USDC_DEPOSIT) throw new Error("Fund below 600 USDC deposited after setup");

  deployment.demo = demo;
  writeDeployment(deployment);
  log("done", "Demo fund setup finished (deployment.json updated).");
}

main().catch((err) => {
  console.error("\nSETUP FAILED:", err?.message ?? err);
  if (err?.response) console.error("detail:", JSON.stringify(err.response?.data ?? err.response, null, 2));
  process.exit(1);
});
